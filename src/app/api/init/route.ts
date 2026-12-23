import { json, readJson, str } from "@/lib/server/http"
import { verifyLdapPassword } from "@/lib/server/ldap"
import { RecoveryKeyEntryPayload, setOpaque, storeRecoveryKeys } from "@/lib/server/core-api"

export const runtime = "nodejs"

/** Fin de l'initialisation : mot de passe temporaire (LDAP) + dépôt de l'enregistrement OPAQUE */
export async function POST(req: Request) {
  const body = await readJson(req)
  const username = str(body?.username ?? body?.email).trim().toLowerCase()
  const tempPassword = str(body?.tempPassword)
  const record = str(body?.opaqueRegistrationRecord)
    const recoveryKeys = Array.isArray(body?.recoveryKeys)
      ? (body.recoveryKeys as RecoveryKeyEntryPayload[])
      : []

  if (!username || !tempPassword || !record) {
    return json({ success: false, error: "required" }, 400)
  }

  try {
    if (!(await verifyLdapPassword(username, tempPassword))) {
      return json({ success: false, error: "invalid_credentials" }, 401)
    }

    const result = await setOpaque(username, record)
    if (!result.success) return json({ success: false, error: result.code }, 400)

      if (recoveryKeys.length > 0) {
            await storeRecoveryKeys({ username, keys: recoveryKeys })
      }
    return json({ success: true, redirect_to: process.env.WEBMAIL_DOMAIN_WP || "/login" })
  } catch (err) {
    console.error("Init error:", err)
    return json({ success: false, error: "generic" }, 500)
  }
}
