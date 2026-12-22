import { WORD_LIST } from "./wordlist"
import { bufferToBase64, sha256Hex } from "../crypto"
import {
  DEFAULT_ARGON2_PARAMS,
  deriveAesKeyFromSecret,
  normalizeWords,
} from "./kdf"
import type { GeneratedRecoveryBundle, RecoveryKeyEntry } from "./types"

function randomIndex(maxExclusive: number): number {
  if (maxExclusive <= 0) throw new Error("WORD_LIST must not be empty")
  const maxUint32 = 0xffffffff
  const limit = maxUint32 - (maxUint32 % maxExclusive)
  const buf = new Uint32Array(1)

  while (true) {
    crypto.getRandomValues(buf)
    if (buf[0] < limit) return buf[0] % maxExclusive
  }
}

export function generateRecoveryWords(wordCount = 15): { words: string[] } {
  const words = Array.from({ length: wordCount }, () => WORD_LIST[randomIndex(WORD_LIST.length)])
  return { words }
}

export async function wrapKeyWithSecret(
  keyToWrap: Uint8Array,
  secret: string,
  id: string,
  type: "pass" | "words",
  hash?: string
): Promise<RecoveryKeyEntry> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))

  const aesKey = await deriveAesKeyFromSecret(secret, salt, "encrypt", {
    kdf: "argon2id",
    params: DEFAULT_ARGON2_PARAMS,
  })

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
    kdf_params: { ...DEFAULT_ARGON2_PARAMS },
    salt: bufferToBase64(salt),
    iv: bufferToBase64(iv),
    ciphertext: bufferToBase64(new Uint8Array(cipherBuffer)),
    hash,
  }
}

export async function createRecoveryBundle(password: string): Promise<GeneratedRecoveryBundle> {
  const recoveryKeyBytes = crypto.getRandomValues(new Uint8Array(32))
  const { words } = generateRecoveryWords(15)
  const normalizedList = normalizeWords(words)

  const threeWords = normalizedList.slice(0, 3).join(" ")
  const normalizedWords = normalizedList.join(" ")
  const hash = await sha256Hex(threeWords)

  const [passEntry, wordsEntry] = await Promise.all([
    wrapKeyWithSecret(recoveryKeyBytes, password, "rec-pass-1", "pass"),
    wrapKeyWithSecret(recoveryKeyBytes, normalizedWords, "rec-words-1", "words", hash),
  ])

  return {
    recoveryKeyBytes,
    recoveryWords: normalizedList,
    entries: [passEntry, wordsEntry],
  }
}
