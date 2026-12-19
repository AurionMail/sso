import { jsPDF } from "jspdf"
import { argon2id } from "hash-wasm"
import { WORD_LIST } from "./wordlist"

export type KDFParams = {
  m: number
  t: number
  p: number
}

export type RecoveryKeyEntry = {
  id: string
  type: "words" | "pass" | "user"
  alg: "AES-256-GCM" | "PGP"
  kdf?: "argon2id" | "pbkdf2-sha256"
  kdf_params?: KDFParams
  salt?: string
  iv?: string
  user_mail?: string
  ciphertext: string
  hash?: string
}

export type GeneratedRecoveryBundle = {
  recoveryKeyBytes: Uint8Array
  recoveryWords: string[]
  entries: RecoveryKeyEntry[]
}

const ARGON2_PARAMS: KDFParams = {
  m: 65536, // 64 MiB (en KiB)
  t: 3,     // itérations
  p: 1,     // parallélisme
}

function toBase64(bytes: Uint8Array): string {
  let bin = ""
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin)
}

function randomIndex(maxExclusive: number): number {
  if (maxExclusive <= 0) throw new Error("WORD_LIST must not be empty")
  const maxUint32 = 0xffffffff
  const limit = maxUint32 - (maxUint32 % maxExclusive)
  const buf = new Uint32Array(1)

  while (true) {
    crypto.getRandomValues(buf)
    if (buf[0] < limit) {
      return buf[0] % maxExclusive
    }
  }
}

export function generateRecoveryWords(wordCount = 15): { words: string[] } {
  const words: string[] = []
  for (let i = 0; i < wordCount; i++) {
    words.push(WORD_LIST[randomIndex(WORD_LIST.length)])
  }
  return { words }
}

async function deriveAesKeyWithArgon2id(
  secret: string,
  salt: Uint8Array,
  params: KDFParams = ARGON2_PARAMS
): Promise<CryptoKey> {
  const rawKey = await argon2id({
    password: secret,
    salt,
    parallelism: params.p,
    iterations: params.t,
    memorySize: params.m,
    hashLength: 32,
    outputType: "binary",
  })

  return crypto.subtle.importKey(
    "raw",
    rawKey as unknown as BufferSource,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"]
  )
}

async function wrapKeyWithSecret(
  keyToWrap: Uint8Array,
  secret: string,
  id: string,
  type: "pass" | "words",
  hash?: string
): Promise<RecoveryKeyEntry> {
  const salt = new Uint8Array(16)
  const iv = new Uint8Array(12)
  crypto.getRandomValues(salt)
  crypto.getRandomValues(iv)

  const aesKey = await deriveAesKeyWithArgon2id(secret, salt, ARGON2_PARAMS)
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as unknown as BufferSource },
    aesKey,
    keyToWrap as unknown as BufferSource
  )

  return {
    id,
    type,
    alg: "AES-256-GCM",
    kdf: "argon2id",
    kdf_params: { ...ARGON2_PARAMS },
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(cipherBuffer)),
    hash,
  }
}

async function sha256Hex(input: string): Promise<string> {
  const buffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(input)
  )

  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
}

export async function createRecoveryBundle(password: string): Promise<GeneratedRecoveryBundle> {
  const recoveryKeyBytes = new Uint8Array(32)
  crypto.getRandomValues(recoveryKeyBytes)

  const { words } = generateRecoveryWords(15)
  const threeWords = words.slice(0, 3).join(" ")
  const normalizedWords = words.join(" ")
  const hash = await sha256Hex(threeWords)

  const [passEntry, wordsEntry] = await Promise.all([
    wrapKeyWithSecret(recoveryKeyBytes, password, "rec-pass-1", "pass"),
    wrapKeyWithSecret(recoveryKeyBytes, normalizedWords, "rec-words-1", "words", hash),
  ])

  return {
    recoveryKeyBytes,
    recoveryWords: words,
    entries: [passEntry, wordsEntry],
  }
}

export function downloadRecoveryPdf(username: string, words: string[]) {
  const doc = new jsPDF()
  doc.setFontSize(18)
  doc.text("AurionMail - Recovery Words", 20, 25)

  doc.setFontSize(11)
  doc.text(`Account: ${username}`, 20, 38)
  doc.text("Keep these words offline. Anyone with them can recover your account.", 20, 46)

  doc.setFontSize(13)
  words.forEach((word, index) => {
    const col = index < 6 ? 20 : (index < 12 ? 80 : 140)
    const row = 65 + (index % 6) * 12
    doc.text(`${index + 1}. ${word}`, col, row)
  })

  doc.save(`aurionmail-recovery-${username}.pdf`)
}