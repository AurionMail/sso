const url = (path: string) => `${process.env.CORE_API_URL}${path}`
const internalHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${process.env.CORE_API_INTERNAL_SECRET}`,
})

/** Enregistrement OPAQUE d'un utilisateur dans l'API Core. */
export async function getOpaque(username: string): Promise<string | null> {
  try {
    const res = await fetch(url("/api/internal/opaque/get"), {
      method: "POST",
      headers: internalHeaders(),
      body: JSON.stringify({ username }),
      cache: "no-store",
    })
    if (!res.ok) return null
    const data = await res.json()
    return data.opaque || null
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
