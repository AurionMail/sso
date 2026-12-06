import { Client } from "ldapts"

// Échappement RFC 4514 d'une valeur de DN (évite l'injection via le nom d'utilisateur)
const escapeDnValue = (v: string) =>
  v
    .replace(/[\\,+"<>;=]/g, "\\$&")
    .replace(/^[#\s]/, "\\$&")
    .replace(/\s$/, "\\ ")

/** Vérifie un mot de passe (temporaire) par bind LDAP. */
export async function verifyLdapPassword(username: string, password: string): Promise<boolean> {
  // Un bind LDAP avec mot de passe vide est un bind anonyme : il "réussit".
  if (!username || !password) return false

  const pattern = process.env.LDAP_USER_DN_PATTERN || "uid={username},ou=users,dc=domaine,dc=fr"
  const dn = pattern.replace("{username}", escapeDnValue(username.toLowerCase()))
  const client = new Client({ url: process.env.LDAP_URL || "ldap://localhost:3890" })

  try {
    await client.bind(dn, password)
    return true
  } catch (err) {
    console.error(`[LDAP] bind failed for ${dn}:`, err)
    return false
  } finally {
    await client.unbind().catch(() => {})
  }
}
