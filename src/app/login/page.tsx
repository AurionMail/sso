import { notFound, redirect } from "next/navigation"
import { hydraAdmin } from "@/lib/server/hydra"
import { first, type SearchParams } from "@/lib/server/search-params"
import { LoginForm } from "./LoginForm"

export const dynamic = "force-dynamic"

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams
  const challenge = first(sp.login_challenge)
  if (!challenge) notFound()

  const loginRequest = await hydraAdmin.getOAuth2LoginRequest({ loginChallenge: challenge })

  // L'utilisateur a déjà une session Hydra : on accepte directement
  if (loginRequest.skip) {
    const { redirect_to } = await hydraAdmin.acceptOAuth2LoginRequest({
      loginChallenge: challenge,
      acceptOAuth2LoginRequest: { subject: String(loginRequest.subject) },
    })
    redirect(redirect_to)
  }

  if (process.env.EXTERNAL_OIDC_ISSUER) {
    redirect(`/login/oidc/redirect?login_challenge=${encodeURIComponent(challenge)}`)
  }

  return (
    <LoginForm
      challenge={challenge}
      hint={loginRequest.oidc_context?.login_hint ?? ""}
      webmailDomain={process.env.WEBMAIL_DOMAIN_WP ?? ""}
      initialError={first(sp.error) ?? ""}
    />
  )
}
