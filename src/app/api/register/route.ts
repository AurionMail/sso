import { json, readJson, str } from "@/lib/server/http"
import { createLdapUser } from "@/lib/server/ldap"
import { isUsernameTaken, setOpaque } from "@/lib/server/core-api"
import { checkValidationChainValidity } from "@/lib/server/validation-chain"

export const runtime = "nodejs"


/**  verify validation_chain + create LDAP user + dépôt de l'enregistrement OPAQUE */
export async function POST(req: Request) {
  if(process.env.ALLOW_REGISTERING_WITH_VALIDATION_CHAIN !== "true") {
    return json({ success: false, error: "registration_disabled" }, 403)
  }
  const body = await readJson(req)
  let username = str(body?.username).trim().toLowerCase()
  const validationChain = str(body?.validationChain)
  const record = str(body?.opaqueRegistrationRecord)

  if (!username || !validationChain || !record) {
    return json({ success: false, error: "required" }, 400)
  }

  username = username.split("@")[0]
  if (!username || username.length < 3) {
    return json({ success: false, error: "required" }, 400)
  }

  try {
    if (!(await checkValidationChainValidity(validationChain))) {
      return json({ success: false, error: "invalid_credentials" }, 401)
    }

    // Vérification avant toute création LDAP ou OPAQUE
    if (await isUsernameTaken(username)) {
      return json({ success: false, error: "username_taken" }, 409)
    }

    const email = `${username}@${process.env.MAIL_DOMAIN}`

    await createLdapUser({
      username,
      firstName: "",
      lastName: "",
      email,
      password: crypto.randomUUID(),
    })

    const result = await setOpaque(username, record)
    if (!result.success) return json({ success: false, error: result.code }, 400)

    return json({ success: true, redirect_to: process.env.WEBMAIL_DOMAIN_WP || "/login" })
  } catch (err) {
    console.error("Init error:", err)
    return json({ success: false, error: "generic" }, 500)
  }
}