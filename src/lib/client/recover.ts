import { argon2id } from "hash-wasm"
import { wrapKeyWithSecret } from "./recovery"

export type KDFParams = {
  m: number
  t: number
  p: number
}

export type RecoveryKeyEntry = {
  id?: string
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

export type EncryptedMasterKey = {
  version: number
  alg: string
  iv: string
  ciphertext: string
  aad?: string
}

export type WordsRecoveryBundle = {
  format: string
  version: number
  recovery_key: RecoveryKeyEntry
  encrypted_master_key: EncryptedMasterKey
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

export function normalizeWords(words: string[]): string[] {
  return words.map((w) => w.trim().toLowerCase())
}

async function deriveAesKeyFromEntry(entry: RecoveryKeyEntry, secret: string): Promise<CryptoKey> {
  if (!entry.salt) throw new Error("Missing salt on recovery_key")
  const salt = base64ToBytes(entry.salt)
  const kdf = (entry.kdf ?? "argon2id").toLowerCase()

  if (kdf === "argon2id") {
    const params = entry.kdf_params ?? { m: 65536, t: 3, p: 1 }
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
      ["decrypt"]
    )
  }

  if (kdf === "pbkdf2-sha256" || kdf === "pbkdf2") {
    const iterations = entry.kdf_params?.t ?? 210_000
    const baseKey = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      "PBKDF2",
      false,
      ["deriveKey"]
    )
    return crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: salt as unknown as BufferSource,
        iterations,
        hash: "SHA-256",
      },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    )
  }

  throw new Error(`Unsupported KDF: ${entry.kdf}`)
}

/**
 * Déchiffre R avec les 15 mots, puis déchiffre la clé maître HKDF avec R.
 */
export async function decryptMasterKeyMaterialWithWords(
  words: string[],
  bundle: WordsRecoveryBundle,
  password: string
): Promise<{masterBytes: Uint8Array, newRKeyWithPass: RecoveryKeyEntry}> {
  const normalized = normalizeWords(words)
  if (normalized.length !== 15 || normalized.some((w) => !w)) {
    throw new Error("15 recovery words are required")
  }

  const entry = bundle.recovery_key
  if (!entry.iv || !entry.ciphertext) {
    throw new Error("Invalid recovery_key envelope")
  }

  const secret = normalized.join(" ")
  const wrappingKey = await deriveAesKeyFromEntry(entry, secret)

  const recoveryKeyBytes = new Uint8Array(
    await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: base64ToBytes(entry.iv) as unknown as BufferSource },
      wrappingKey,
      base64ToBytes(entry.ciphertext) as unknown as BufferSource
    )
  )

  // we have the raw unecrypted R key, so we can encrypt it with the new password to replace the pass entry in the bundle.
  const newRKeyWithPass =  await wrapKeyWithSecret(recoveryKeyBytes, password, "rec-pass-1", "pass")

  try {
    const keyR = await crypto.subtle.importKey(
      "raw",
      recoveryKeyBytes as unknown as BufferSource,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    )

    const aad = bundle.encrypted_master_key.aad
      ? new TextEncoder().encode(bundle.encrypted_master_key.aad)
      : undefined

    const masterKeyBuffer = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: base64ToBytes(bundle.encrypted_master_key.iv) as unknown as BufferSource,
        ...(aad ? { additionalData: aad as unknown as BufferSource } : {}),
      },
      keyR,
      base64ToBytes(bundle.encrypted_master_key.ciphertext) as unknown as BufferSource
    )

    return {masterBytes: new Uint8Array(masterKeyBuffer), newRKeyWithPass}
  } finally {
    recoveryKeyBytes.fill(0)
  }
}

/**
 * Reconstruit la CryptoKey HKDF maître côté client.
 */
export async function importMasterHkdfKey(
  masterKeyBytes: Uint8Array,
  extractable = false
): Promise<CryptoKey> {
  try {
    return await crypto.subtle.importKey(
      "raw",
      masterKeyBytes as unknown as BufferSource,
      "HKDF",
      extractable,
      ["deriveKey", "deriveBits"]
    )
  } finally {
    masterKeyBytes.fill(0)
  }
}