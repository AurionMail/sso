import * as client from "openid-client"

let cached: Promise<client.Configuration> | undefined

export function getOidcConfig(): Promise<client.Configuration> {
  if (!cached) {
    cached = client
      .discovery(
        new URL(process.env.EXTERNAL_OIDC_ISSUER!),
        process.env.EXTERNAL_OIDC_CLIENT_ID!,
        process.env.EXTERNAL_OIDC_CLIENT_SECRET!,
      )
      .catch((err) => {
        cached = undefined // réessayer à la prochaine requête
        throw err
      })
  }
  return cached
}
