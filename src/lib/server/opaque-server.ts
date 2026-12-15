import * as opaque from "@serenity-kit/opaque"
import { getOpaque, verifyUnlockCode } from "./core-api"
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
    registrationRecord: registrationRecord.opaque,
    startLoginRequest,
  })

  const sessionId = stores.opaque.put({ serverLoginState, username, accountState: registrationRecord.state })
  return { sessionId, loginResponse }
}

export type FinishResult = "ok" | "invalid_session" | "invalid_credentials"

/** Vérifie KE3. La session est à usage unique. */
export async function finishOpaqueLogin(sessionId: string, username: string, ke3: string, enableCode?: string, bypassCheck: boolean = false): Promise<FinishResult> {
  const session = stores.opaque.take(sessionId)
  if (!session || session.username !== username) return "invalid_session"
  try {
    const res = opaque.server.finishLogin({
      finishLoginRequest: ke3,
      serverLoginState: session.serverLoginState,
    })
    if(session.accountState == 'active' || bypassCheck){
        return res?.sessionKey ? "ok" : "invalid_credentials"
    }else if(session.accountState == 'held' && enableCode){
      const isCodeValid = (await verifyUnlockCode({ unlockCode: enableCode, targetUsername: username })).valid
      return (isCodeValid && res?.sessionKey) ? "ok" : "invalid_credentials"
    }else{
      return "invalid_credentials"
    }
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
