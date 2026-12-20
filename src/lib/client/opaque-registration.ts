import { hashPassword, loadOpaque, postJson } from "@/lib/client/auth"
import { createRecoveryBundle } from "@/lib/client/recovery/recovery"

export async function registerOpaqueAndRecovery(params: {
  username: string
  password: string
  cryptoErrorMessage: string
}) {
  const { username, password, cryptoErrorMessage } = params

  const opaque = await loadOpaque()
  const hashed = await hashPassword(password, username)

  const { registrationRequest, clientRegistrationState } = opaque.client.startRegistration({
    password: hashed,
  })

  const startRes = await postJson("/api/init/start", { username, registrationRequest })
  if (!startRes.ok) throw new Error(cryptoErrorMessage)
  const { registrationResponse } = await startRes.json()

  const { registrationRecord } = opaque.client.finishRegistration({
    clientRegistrationState,
    registrationResponse,
    password: hashed,
  })

  const recoveryBundle = await createRecoveryBundle(password)

  return {
    registrationRecord,
    recoveryBundle,
  }
}