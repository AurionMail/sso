"use client"

import { useEffect, useRef } from "react"
import { useTranslations } from "next-intl"
import { sendSecretToWebmailBridge } from "@/lib/client/crypto"
import { LockIcon } from "@/components/icons"
import { Card, CardHeader, ErrorAlert } from "@/components/ui"

type Props = {
  redirectTo?: string
  coreApiToken?: string
  webmailDomain?: string
  errorMessage?: string
}

export function SsoClient({ redirectTo = "", coreApiToken = "", webmailDomain = "", errorMessage = "" }: Props) {
  const t = useTranslations("login")
  const ran = useRef(false) // StrictMode (dev) exécute les effets deux fois

  useEffect(() => {
    if (errorMessage || ran.current) return
    ran.current = true

    ;(async () => {
      try {
        if (webmailDomain && coreApiToken) {
          await sendSecretToWebmailBridge(webmailDomain, "SSO_LOGIN", "SSO_LOGIN", "SSO_LOGIN", coreApiToken)
        }
      } catch (err) {
        console.error(err)
      } finally {
        if (redirectTo) window.location.href = redirectTo
      }
    })()
  }, [errorMessage, redirectTo, coreApiToken, webmailDomain])

  return (
    <Card>
      <CardHeader
        icon={<LockIcon className="w-8 h-8 animate-pulse" />}
        title={t("title")}
        subtitle={t("subtitle")}
        titleId="login-title"
      />
      <div className="px-8 pb-8">
        <ErrorAlert message={errorMessage} />
      </div>
    </Card>
  )
}
