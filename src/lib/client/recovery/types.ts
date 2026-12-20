export type KDFParams = {
  m: number // KiB (argon2id)
  t: number // itérations (argon2id) ou PBKDF2
  p: number // parallélisme (argon2id)
}

export type RecoveryKeyEntry = {
  id?: string
  type: "words" | "pass" | "user"
  alg: "AES-256-GCM" | "PGP"
  kdf?: "argon2id" | "pbkdf2-sha256" | "pbkdf2"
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

export type GeneratedRecoveryBundle = {
  recoveryKeyBytes: Uint8Array
  recoveryWords: string[]
  entries: RecoveryKeyEntry[]
}