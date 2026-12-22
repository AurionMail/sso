import { argon2id } from "hash-wasm"
import type { KdfParams, RecoveryKeyEntry } from "./types"

export const DEFAULT_ARGON2_PARAMS: KdfParams = {
  m: 65536, // 64 MiB
  t: 3,
  p: 1,
}

export function normalizeWords(words: string[]): string[] {
  return words.map((w) => w.trim().toLowerCase())
}

export async function deriveAesKeyFromSecret(
  secret: string,
  salt: Uint8Array,
  usage: KeyUsage,
  options?: {
    kdf?: RecoveryKeyEntry["kdf"]
    params?: KdfParams
  }
): Promise<CryptoKey> {
  const kdf = (options?.kdf ?? "argon2id").toLowerCase()

  if (kdf === "argon2id") {
    const params = options?.params ?? DEFAULT_ARGON2_PARAMS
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
      [usage]
    )
  }
  throw new Error(`Unsupported KDF: ${options?.kdf}`)
}


export async function deriveAesKeyFromBits(
  bits: Uint8Array<ArrayBufferLike>,
  usage: KeyUsage,
): Promise<CryptoKey> {

    return crypto.subtle.importKey(
      "raw",
      bits as BufferSource,
      { name: "AES-GCM", length: 256 },
      false,
      [usage]
    )
}