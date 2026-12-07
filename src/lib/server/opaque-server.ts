import * as opaque from "@serenity-kit/opaque"
import { getOpaque } from "./core-api"
import { stores } from "./ttl-store"

export { opaque }

export async function getServerSetup(): Promise<string> {
  await opaque.ready
  const setup = process.env.OPAQUE_SERVER_SETUP
  if (!setup) {
    throw new Error("OPAQUE_SERVER_SETUP is not set. Generate one with `npm run opaque:setup`.")
  }
  return setup
}

/** KE1 -> KE2. Renvoie null si l'utilisateur n'a pas d'enregistrement OPAQUE. */
export async function startOpaqueLogin(username: string, startLoginRequest: string) {
  const registrationRecord = await getOpaque(username)
  if (!registrationRecord) return null

  const { serverLoginState, loginResponse } = opaque.server.startLogin({
    serverSetup: await getServerSetup(),
    userIdentifier: username,
    registrationRecord,
    startLoginRequest,
  })

  const sessionId = stores.opaque.put({ serverLoginState, username })
  return { sessionId, loginResponse }
}

export type FinishResult = "ok" | "invalid_session" | "invalid_credentials"

/** Vérifie KE3. La session est à usage unique. */
export function finishOpaqueLogin(sessionId: string, username: string, ke3: string): FinishResult {
  const session = stores.opaque.take(sessionId)
  if (!session || session.username !== username) return "invalid_session"
  try {
    const res = opaque.server.finishLogin({
      finishLoginRequest: ke3,
      serverLoginState: session.serverLoginState,
    })
    return res?.sessionKey ? "ok" : "invalid_credentials"
  } catch (err) {
    console.error("[OPAQUE] KE3 validation failed:", err)
    return "invalid_credentials"
  }
}

export async function createRegistrationResponse(registrationRequest: string, username: string) {
  return opaque.server.createRegistrationResponse({
    serverSetup: await getServerSetup(),
    userIdentifier: username,
    registrationRequest,
  })
}
