"use client"

import { useEffect, useRef } from "react"
import { useTranslations } from "next-intl"
import { logoutFromBridges } from "@/lib/client/bridge"
import { CheckCircleIcon, LoginIcon } from "@/components/icons"
import { Card, CardHeader, NoticeBox, primaryBtnCls } from "@/components/ui"

export function ChangedPasswordClient({
  webmailDomain,
  cryptpadDomain,
}: {
  webmailDomain: string
  cryptpadDomain: string
}) {
  const t = useTranslations("changedPassword")
  const ran = useRef(false)

  // Après un changement de mot de passe, on ne déconnecte que CryptPad
  // pour éviter d'uploader un arbre chiffré avec une mauvaise clé.
  useEffect(() => {
    if (ran.current) return
    ran.current = true
    logoutFromBridges([{ name: "CryptPad", origin: cryptpadDomain }]).catch((err) =>
      console.error("error when propagating logout:", err),
    )
  }, [cryptpadDomain])

  return (
    <Card>
      <CardHeader
        icon={<CheckCircleIcon className="w-8 h-8" />}
        tone="success"
        title={t("changedPasswordTitle")}
        subtitle={t("changedPasswordSubTitle")}
        titleId="logged-out-title"
      />

      <div className="px-8 pb-8 space-y-6">
        <NoticeBox>{t("changedPasswordNotice")}</NoticeBox>

        <div className="space-y-3 pt-1">
          <a href={webmailDomain} className={primaryBtnCls}>
            <div className="flex items-center gap-2">
              <LoginIcon className="w-4 h-4" />
              <span>{t("changePasswordComeBack")}</span>
            </div>
          </a>
        </div>
      </div>
    </Card>
  )
}
