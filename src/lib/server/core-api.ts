const url = (path: string) => `${process.env.CORE_API_URL}${path}`
const internalHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${process.env.CORE_API_INTERNAL_SECRET}`,
})

/** Enregistrement OPAQUE d'un utilisateur dans l'API Core. */
export async function getOpaque(username: string): Promise<{opaque: string, state: string} | null> {
  try {
    const res = await fetch(url("/api/internal/opaque/get"), {
      method: "POST",
      headers: internalHeaders(),
      body: JSON.stringify({ username }),
      cache: "no-store",
    })
    if (!res.ok) return null
    const data = await res.json()
    return {opaque: data.opaque, state: data.state}
  } catch (err) {
    console.error("Can't get OPAQUE record from Core API:", err)
    return null
  }
}

export type SetOpaqueResult =
  | { success: true }
  | { success: false; code: "invalid_credentials" | "generic" }

export async function setOpaque(username: string, opaque: string): Promise<SetOpaqueResult> {
  try {
    const res = await fetch(url("/api/internal/opaque/set"), {
      method: "POST",
      headers: internalHeaders(),
      body: JSON.stringify({ username, opaque }),
      cache: "no-store",
    })
    if (!res.ok) {
      const code = res.status === 401 || res.status === 400 ? "invalid_credentials" : "generic"
      return { success: false, code }
    }
    return { success: true }
  } catch (err) {
    console.error(`[CoreAPI] Error setting OPAQUE record for ${username}:`, err)
    return { success: false, code: "generic" }
  }
}

/** Dépose un secret (ou un simple login token) à récupérer par le webmail. Lève une erreur en cas d'échec. */
export async function storeBridgeSecret(p: {
  encryptedData: string
  ttlSeconds: number
  id: string
  loginToken: string
  username: string
}): Promise<void> {
  const res = await fetch(url("/api/internal/bridge/secret"), {
    method: "POST",
    headers: internalHeaders(),
    body: JSON.stringify(p),
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`Error API Bridge: ${res.status} ${res.statusText}`)
}

function bearer(token: string) {
  return { "Content-Type": "application/json", Authorization: `Bearer ${token}` }
}

export async function getCurrentUser(token: string): Promise<{ email: string } | null> {
  const res = await fetch(url("/api/auth/me"), { headers: bearer(token), cache: "no-store" })
  if (!res.ok) return null
  const data = await res.json()
  return typeof data.email === "string" ? { email: data.email } : null
}

export async function invalidateTokens(token: string): Promise<boolean> {
  const res = await fetch(url("/api/auth/logout"), { headers: bearer(token), cache: "no-store" })
  return res.ok
}

export type VerifyUnlockCodeResult =
  | { valid: true; state: string }
  | { valid: false; state?: string; reason?: string; error?: string }

export async function verifyUnlockCode(params: {
  targetUserId?: string
  targetUsername?: string
  unlockCode: string
}): Promise<VerifyUnlockCodeResult> {
  try {
    const body: Record<string, string> = {
      unlock_code: params.unlockCode,
    }
    if (params.targetUserId) body.target_user_id = params.targetUserId
    if (params.targetUsername) body.target_username = params.targetUsername

    const res = await fetch(url("/api/internal/proxies/verify-code"), {
      method: "POST",
      headers: internalHeaders(),
      body: JSON.stringify(body),
      cache: "no-store",
    })

    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      return {
        valid: false,
        error: typeof data?.error === "string" ? data.error : `HTTP ${res.status}`,
      }
    }

    return {
      valid: Boolean(data?.valid),
      state: typeof data?.state === "string" ? data.state : undefined,
      reason: typeof data?.reason === "string" ? data.reason : undefined,
    }
  } catch (err) {
    console.error("[CoreAPI] Error verifying unlock code:", err)
    return { valid: false, error: "Network or server error" }
  }
}

export async function isUsernameTaken(username: string): Promise<boolean> {

  const res = await fetch(url(`/api/auth/check`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
    cache: "no-store",
  })

  if (!res.ok) {
    throw new Error(`Username check failed with status ${res.status}`)
  }

  const data: { exists?: boolean } = await res.json()
  return Boolean(data.exists)
}


export type RecoveryKeyEntryPayload = {
  id: string
  type: "words" | "pass" | "user"
  alg: "AES-256-GCM" | "PGP"
  kdf?: "argon2id" | "pbkdf2-sha256"
  kdf_params?: { m: number; t: number; p: number }
  salt?: string
  iv?: string
  user_mail?: string
  ciphertext: string
  hash?: string
}

export async function storeRecoveryKeys(params: {
  username: string
  format?: string
  keys: RecoveryKeyEntryPayload[]
}): Promise<void> {
  const res = await fetch(url("/api/internal/recovery-vault/keys"), {
    method: "POST",
    headers: internalHeaders(),
    body: JSON.stringify({
      username: params.username,
      format: params.format ?? "aurionmail-recovery-data",
      keys: params.keys,
    }),
    cache: "no-store",
  })
  if (!res.ok) {
    throw new Error(`Error storing recovery keys: ${res.status} ${res.statusText}`)
  }
}

export type KDFParams = {
  m: number
  t: number
  p: number
}

export type EncryptedMasterKeyPayload = {
  version: number
  alg: string
  iv: string
  ciphertext: string
  aad?: string
}

export type WordsRecoveryResponse = {
  format: string
  version: number
  recovery_key: RecoveryKeyEntryPayload
  encrypted_master_key: EncryptedMasterKeyPayload
}

export async function getWordsRecoveryBundle(params: {
  username: string
  hash: string
}): Promise<WordsRecoveryResponse | null> {
  try {
    const res = await fetch(url("/api/internal/recovery-vault/words"), {
      method: "POST",
      headers: internalHeaders(),
      body: JSON.stringify({
        username: params.username,
        hash: params.hash,
      }),
      cache: "no-store",
    })

    if (res.status === 404 || res.status === 400) {
      return null
    }

    if (!res.ok) {
      throw new Error(`Error fetching words recovery bundle: ${res.status} ${res.statusText}`)
    }

    return (await res.json()) as WordsRecoveryResponse
  } catch (err) {
    console.error("[CoreAPI] Error fetching words recovery bundle:", err)
    throw err
  }
}
export type Argon2ParamsPayload = {
  memoryCost: number
  timeCost: number
  parallelism: number
}

export type WebAuthnDataPayload = {
  credentialId: string
  encryptedPassphrase: string
  iv: string
}

export type KeyCapabilitiesPayload = {
  canSign: boolean
  canEncrypt: boolean
}

export type PGPKeyPayload = {
  id: string
  email: string
  accountId?: string | undefined
  publicKey: string
  encryptedPrivateKey: string
  salt: string
  iv: string
  kdfIterations: number
  webauthn?: WebAuthnDataPayload
  issuer: string
  subject: string
  serialNumber: string
  notBefore: string
  notAfter?: string | undefined
  fingerprint: string
  algorithm: string
  capabilities: KeyCapabilitiesPayload
  default?: boolean
  main?: boolean
  recovery?: boolean
  recoverable?: boolean
  aesSalt?: string
  argon2Params?: Argon2ParamsPayload | undefined
  serverSide?: boolean
}

export type TrustedUserRecoveryBundle = {
  status: "ready"
  format: string
  version: number
  recovery_key: RecoveryKeyEntryPayload
  encrypted_master_key: EncryptedMasterKeyPayload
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

export class RecoveryApiError extends Error {
  readonly status: number
  readonly body?: string

  constructor(status: number, message: string, body?: string) {
    super(message)
    this.name = "RecoveryApiError"
    this.status = status
    this.body = body
  }
}

export async function getContactRecoveryBundle(params: {
  username: string
  trusted_user: string
}): Promise<TrustedUserRecoveryResult> {
  const payload = {
    username: params.username,
    trusted_user_mail: params.trusted_user,
  }

  let res: Response
  try {
    res = await fetch(url("/api/internal/recovery-vault/trusted-user"), {
      method: "POST",
      headers: internalHeaders(),
      body: JSON.stringify(payload),
      cache: "no-store",
    })
  } catch (err) {
    console.error("[CoreAPI] Network error fetching trusted-user recovery bundle:", err)
    throw err
  }

  if (res.status === 404 || res.status === 400) {
    return { kind: "not_found" }
  }

  if (res.status === 202 || res.status === 425) {
    const waiting = (await res.json()) as TrustedUserRecoveryWaiting
    return {
      kind: "waiting",
      waiting: {
        ...waiting,
        status: "waiting_period",
      },
      httpStatus: res.status,
    }
  }

  if (!res.ok) {
    const rawBody = await res.text().catch(() => "")
    const err = new RecoveryApiError(
      res.status,
      `Error fetching trusted-user recovery bundle: ${res.status} ${res.statusText}`,
      rawBody || undefined,
    )
    console.error("[CoreAPI]", err.message, rawBody)
    throw err
  }

  const data = (await res.json()) as Omit<TrustedUserRecoveryBundle, "status" | "vault_keys"> & {
    vault_keys?: PGPKeyPayload[] | null
  }

  return {
    kind: "ready",
    bundle: {
      ...data,
      status: "ready",
      vault_keys: data.vault_keys ?? [],
    },
  }
}