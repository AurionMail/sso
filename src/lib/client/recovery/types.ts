// 1. Primitives partagées
export type Argon2Params = {
  memoryCost: number
  timeCost: number
  parallelism: number
}

export type KeyCapabilities = {
  canSign: boolean
  canEncrypt: boolean
}

export type KdfParams = {
  m: number // KiB (argon2id)
  t: number // itérations (argon2id) ou PBKDF2
  p: number // parallélisme (argon2id)
}

export type WebAuthnData<TBuffer = string> = {
  credentialId: TBuffer
  encryptedPassphrase: TBuffer
  iv: TBuffer
}

// 2. Clés Vault (générique : string pour l'API/JSON, ArrayBuffer pour WebCrypto)
export type VaultKeyBase<TBuffer> = {
  id: string
  email: string
  emails?: string[]
  accountId?: string
  publicKey: string
  encryptedPrivateKey: TBuffer
  salt: TBuffer
  iv: TBuffer
  kdfIterations: number
  webauthn?: WebAuthnData<TBuffer>
  issuer: string
  subject: string
  serialNumber?: string
  notBefore: string
  notAfter?: string
  fingerprint: string
  algorithm: string
  capabilities: KeyCapabilities
  default?: boolean
  main?: boolean
  recovery?: boolean
  recoverable?: boolean
  aesSalt?: TBuffer
  argon2Params?: Argon2Params
  serverSide?: boolean
}

export type PGPKeyPayload = VaultKeyBase<string>//used for API/JSON representation of PGP keys
export type KeyRecord = VaultKeyBase<ArrayBuffer>// used for WebCrypto representation of PGP keys

// 3. Recovery entries & bundles
export type RecoveryKeyEntry = {
  id?: string
  type: "words" | "pass" | "user"
  alg: "AES-256-GCM" | "PGP"
  kdf?: "argon2id" | "pbkdf2-sha256" | "pbkdf2"
  kdf_params?: KdfParams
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

export type RecoveryBundleBase = {
  format: string
  version: number
  recovery_key: RecoveryKeyEntry
  encrypted_master_key: EncryptedMasterKey
}

export type WordsRecoveryBundle = RecoveryBundleBase

export type GeneratedRecoveryBundle = {
  recoveryKeyBytes: Uint8Array
  recoveryWords: string[]
  entries: RecoveryKeyEntry[]
}

export type TrustedUserRecoveryBundle = RecoveryBundleBase & {
  status: "ready"
  vault_keys: PGPKeyPayload[]
}

export type TrustedUserRecoveryWaiting = {
  status: "waiting_period"
  message?: string
  retry_after_seconds: number
  available_at: string
}

export type TrustedUserRecoveryResult =
  | { kind: "ready"; bundle: TrustedUserRecoveryBundle }
  | { kind: "waiting"; waiting: TrustedUserRecoveryWaiting; httpStatus: 202 | 425 }
  | { kind: "not_found" }