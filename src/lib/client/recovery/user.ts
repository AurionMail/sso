import { base64ToBuffer, bufferToHex, processSecret, sendSecretToWebmailBridge } from "@/lib/client/crypto"
import { decryptMasterKeyMaterialWithContact } from "@/lib/client/recovery/recover"
import { decryptMessage, unlockPrivateKey } from "@/lib/client/recovery/pgp"
import { hashPassword, loadOpaque, postJson } from "@/lib/client/auth"
import type { TrustedUserRecoveryResult } from "@/lib/server/core-api"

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

export async function executeContactRecovery(params: {
  challenge: string
  targetUsername: string
  targetNewPassword: string
  contactUsername: string
  contactPassword: string
  webmailDomain: string
}): Promise<string | null> {
  const { challenge, targetUsername, targetNewPassword, contactUsername, contactPassword, webmailDomain } = params

  const firstAuth = await authenticateOpaque(contactUsername, contactPassword)
  const bundleResponse = await postJson("/recovery/contact", {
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

  if (!bundlePayload.ready || bundlePayload.result.kind !== "ready") {
    return null
  }

  const bundle = bundlePayload.result.bundle
  const key = bundle.vault_keys[0]
  const convertedKey = {
    ...key,
    encryptedPrivateKey: base64ToBuffer(key.encryptedPrivateKey),
    salt: base64ToBuffer(key.salt),
    iv: base64ToBuffer(key.iv),
    aesSalt: key.aesSalt ? base64ToBuffer(key.aesSalt) : undefined,
    webauthn: key.webauthn
      ? {
          credentialId: base64ToBuffer(key.webauthn.credentialId),
          encryptedPassphrase: base64ToBuffer(key.webauthn.encryptedPassphrase),
          iv: base64ToBuffer(key.webauthn.iv),
        }
      : undefined,
  }
  const unlockedPgpArmored = await unlockPrivateKey(convertedKey, targetNewPassword)
  const masterKey64 = await decryptMessage(unlockedPgpArmored, bundle.recovery_key.ciphertext)
  const { masterBytes, newRKeyWithPass } = await decryptMasterKeyMaterialWithContact(
    masterKey64,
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
  const finishResponse = await postJson("/recovery/contact/finish", {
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

  return bundlePayload.redirect_to ?? null
}