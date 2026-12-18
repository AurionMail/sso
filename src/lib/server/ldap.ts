import { Client } from "ldapts"
import "server-only";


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


export type NewLdapUser = {
  username: string;
  firstName: string;
  lastName: string;
  email?: string;
  password: string;
};

export type LdapUser = {
  username: string;
  firstName: string | null;
  lastName: string | null;
  displayName: string;
  email: string | null;
  createdAt: string | null;
};





export async function createLdapUser(
  user: NewLdapUser
) {
  const url = process.env.LDAP_URL || "ldap://localhost:3890";

  const client = new Client({
    url,
    timeout: 10_000,
    connectTimeout: 5_000,
  });

  try {
    await client.bind(
      process.env.LDAP_ADMIN_BIND_DN || "uid=admin,ou=people,dc=aurionmail,dc=org",
      process.env.LDAP_ADMIN_BIND_PASSWORD || "cool_password",
    );

    const pattern = process.env.LDAP_USER_DN_PATTERN || "uid={username},ou=users,dc=domaine,dc=fr"
    const dn = pattern.replace("{username}", escapeDnValue(user.username.toLowerCase()))
    await client.add(dn, {
      objectClass: ["top", "person", "organizationalPerson", "inetOrgPerson"],
      uid: user.username,
      cn: `${user.firstName} ${user.lastName}`.trim(),
      sn: user.lastName,
      givenName: user.firstName,
      userPassword: user.password,
      ...(user.email ? { mail: user.email } : {}),
    });
  } catch (error) { console.log(error);
    throw new Error(
      "Unable to create the LDAP user. Check the target DN and service account permissions."
    );
  } finally {
    await client.unbind();
    return user;
  }
}

