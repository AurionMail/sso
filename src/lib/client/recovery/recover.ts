import { wrapKeyWithSecret } from "./recovery"
import { deriveAesKeyFromSecret, normalizeWords } from "./kdf"
import type { RecoveryKeyEntry, WordsRecoveryBundle } from "./types"
import { base64ToBuffer } from "../crypto"

async function decryptAesGcm(
  keyBytes: Uint8Array,
  ivEncoded: string,
  ciphertextEncoded: string,
  aadText?: string
): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBytes as unknown as BufferSource,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  )

  const aad = aadText ? new TextEncoder().encode(aadText) : undefined
  const decrypted = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: base64ToBuffer(ivEncoded) as unknown as BufferSource,
      ...(aad ? { additionalData: aad as unknown as BufferSource } : {}),
    },
    cryptoKey,
    base64ToBuffer(ciphertextEncoded) as unknown as BufferSource
  )

  return new Uint8Array(decrypted)
}

export async function decryptMasterKeyMaterialWithWords(
  words: string[],
  bundle: WordsRecoveryBundle,
  password: string
): Promise<{ masterBytes: Uint8Array; newRKeyWithPass: RecoveryKeyEntry }> {
  const normalized = normalizeWords(words)
  if (normalized.length !== 15 || normalized.some((w) => !w)) {
    throw new Error("15 recovery words are required")
  }

  const entry = bundle.recovery_key
  if (!entry.salt || !entry.iv || !entry.ciphertext) {
    throw new Error("Invalid recovery_key envelope")
  }

  const secret = normalized.join(" ")
  const wrappingKey = await deriveAesKeyFromSecret(
    secret,
    new Uint8Array(base64ToBuffer(entry.salt)),
    "decrypt",
    { kdf: entry.kdf, params: entry.kdf_params }
  )

  const recoveryKeyBytes = new Uint8Array(
    await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: base64ToBuffer(entry.iv) as unknown as BufferSource },
      wrappingKey,
      base64ToBuffer(entry.ciphertext) as unknown as BufferSource
    )
  )

  try {
    const newRKeyWithPass = await wrapKeyWithSecret(recoveryKeyBytes, password, "rec-pass-1","pass")
    const masterBytes = await decryptAesGcm(
      recoveryKeyBytes,
      bundle.encrypted_master_key.iv,
      bundle.encrypted_master_key.ciphertext,
      bundle.encrypted_master_key.aad
    )
    return { masterBytes, newRKeyWithPass }
  } finally {
    recoveryKeyBytes.fill(0)
  }
}

export async function decryptMasterKeyMaterialWithContact(
  secret: string,
  bundle: WordsRecoveryBundle,
  password: string
): Promise<{ masterBytes: Uint8Array; newRKeyWithPass: RecoveryKeyEntry }> {

  const entry = bundle.recovery_key
  if (!entry.salt || !entry.iv || !entry.ciphertext) {
    throw new Error("Invalid recovery_key envelope")
  }

  const wrappingKey = await deriveAesKeyFromSecret(
    secret,
    new Uint8Array(base64ToBuffer(entry.salt)),
    "decrypt",
    { kdf: entry.kdf, params: entry.kdf_params }
  )

  const recoveryKeyBytes = new Uint8Array(
    await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: base64ToBuffer(entry.iv) as unknown as BufferSource },
      wrappingKey,
      base64ToBuffer(entry.ciphertext) as unknown as BufferSource
    )
  )

  try {
    const newRKeyWithPass = await wrapKeyWithSecret(recoveryKeyBytes, password, "rec-pass-1","pass")
    const masterBytes = await decryptAesGcm(
      recoveryKeyBytes,
      bundle.encrypted_master_key.iv,
      bundle.encrypted_master_key.ciphertext,
      bundle.encrypted_master_key.aad
    )
    return { masterBytes, newRKeyWithPass }
  } finally {
    recoveryKeyBytes.fill(0)
  }
}