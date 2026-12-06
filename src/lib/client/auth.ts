// Helpers côté navigateur : dérivation Argon2id + OPAQUE (chargés à la demande, jamais côté serveur)

export async function loadOpaque() {
  const opaque = await import("@serenity-kit/opaque")
  await opaque.ready
  return opaque
}

/** Même dérivation que l'ancienne app : le mot de passe n'est jamais envoyé, seulement ce hash sert d'entrée à OPAQUE. */
export async function hashPassword(password: string, username: string): Promise<string> {
  const { argon2id } = await import("hash-wasm")
  return argon2id({
    password,
    salt: new TextEncoder().encode(`auth_salt_${username}`),
    parallelism: 1,
    iterations: 3,
    memorySize: 65536,
    hashLength: 32,
    outputType: "hex",
  })
}

export function postJson(url: string, body: unknown) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  })
}
