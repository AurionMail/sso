import { bufferToHex, processSecret, sendSecretToWebmailBridge } from "@/lib/client/crypto"
import { decryptMasterKeyMaterialWithContact } from "@/lib/client/recovery/recover"
import { decryptMessage, unlockPrivateKey } from "@/lib/client/recovery/pgp"
import { hashPassword, loadOpaque, postJson } from "@/lib/client/auth"
import { TrustedUserRecoveryResult, TrustedUserRecoveryWaiting } from "./types"
import { pgpKeyPayloadToRecord } from "./mapper"

const CHALLENGE_TTL_MS = 30 * 60 * 1000

export class InvalidCredentialsError extends Error {
  constructor() {
    super("INVALID_CREDENTIALS")
  }
}

export function readValidLoginChallenge(): string {
  const raw = localStorage.getItem("login_challenge")
  if (!raw) throw new Error("Expired login challenge.")

  const { challenge, date } = JSON.parse(raw) as { challenge?: string; date?: string }
  if (!challenge || !date || Date.now() - new Date(date).getTime() > CHALLENGE_TTL_MS) {
    throw new Error("Expired login challenge.")
  }
  return challenge
}

export async function authenticateOpaque(username: string, password: string) {
  const opaque = await loadOpaque()
  const hashed = await hashPassword(password, username)

  const { startLoginRequest, clientLoginState } = opaque.client.startLogin({ password: hashed })
  const initRes = await postJson("/api/login/opaque/init", { username, startLoginRequest })
  if (!initRes.ok) throw new Error("OPAQUE challenge failed")

  const { sessionId, loginResponse } = (await initRes.json())

  const result = opaque.client.finishLogin({ clientLoginState, loginResponse, password: hashed })
  if (!result) throw new InvalidCredentialsError()

  return { sessionId, finishLoginRequest: result.finishLoginRequest }
}

export type ContactRecoveryOutcome =
  | { status: "ready"; redirectTo: string | null }
  | { status: "waiting"; waiting: TrustedUserRecoveryWaiting }
  | { status: "not_found" }

export async function executeContactRecovery(params: {
  challenge: string
  targetUsername: string
  targetNewPassword: string
  contactUsername: string
  contactPassword: string
  webmailDomain: string
}): Promise<ContactRecoveryOutcome> {
  const { challenge, targetUsername, targetNewPassword, contactUsername, contactPassword, webmailDomain } = params

  const firstAuth = await authenticateOpaque(contactUsername, contactPassword)
  const bundleResponse = await postJson("/api/recovery/contact", {
    challenge,
    username: contactUsername,
    accessed_user: targetUsername,
    opaqueSessionId: firstAuth.sessionId,
    opaqueKe3: firstAuth.finishLoginRequest,
  })

  if (!bundleResponse.ok) throw new Error("Login failed")

  const bundlePayload = (await bundleResponse.json()) as {
    ready: boolean
    redirect_to?: string
    result: TrustedUserRecoveryResult
  }

  if (bundlePayload.result.kind === "not_found") {
    return { status: "not_found" }
  }

  if (bundlePayload.result.kind === "waiting") {
    return { status: "waiting", waiting: bundlePayload.result.waiting }
  }

  if (!bundlePayload.ready || bundlePayload.result.kind !== "ready") {
    return { status: "not_found" }
  }

  const bundle = bundlePayload.result.bundle
  const key = bundle.vault_keys[0]
  const convertedKey = pgpKeyPayloadToRecord(key)
  const unlockedPgpArmored = await unlockPrivateKey(convertedKey, contactPassword)
  const RKeyBytes = await decryptMessage(bundle.recovery_key.ciphertext, unlockedPgpArmored)
  const { masterBytes, newRKeyWithPass } = await decryptMasterKeyMaterialWithContact(
    RKeyBytes,
    bundle,
    targetNewPassword,
  )

  const secretObject = JSON.stringify({
    secret: bufferToHex(masterBytes),
    threeWordsHash: bundle.recovery_key.hash,
    newPassword: targetNewPassword,
  })

  const { ciphertextHex, ivHex, seedHex } = await processSecret(secretObject)
  const secretId = crypto.randomUUID()
  const loginToken = crypto.randomUUID()

  if (webmailDomain) {
    await sendSecretToWebmailBridge(webmailDomain, secretId, seedHex, ivHex, loginToken, "true")
  }

  const secondAuth = await authenticateOpaque(contactUsername, contactPassword)
  const finishResponse = await postJson("/api/recovery/contact/finish", {
    challenge,
    username: contactUsername,
    accessed_user: targetUsername,
    opaqueSessionId: secondAuth.sessionId,
    opaqueKe3: secondAuth.finishLoginRequest,
    loginToken,
    secret: ciphertextHex,
    secretId,
    recoveryKeys: [newRKeyWithPass],
  })

  if (!finishResponse.ok) throw new Error("Login failed")

  return { status: "ready", redirectTo: bundlePayload.redirect_to ?? null }
}