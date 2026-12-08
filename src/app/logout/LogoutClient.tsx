"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { logoutFromBridges } from "@/lib/client/bridge"
import { postJson } from "@/lib/client/auth"
import { LogoutIcon, Spinner } from "@/components/icons"
import { Card, CardHeader, ErrorAlert, destructiveBtnCls, ghostBtnCls } from "@/components/ui"

type Props = {
  challenge: string
  fromExternalSSO: boolean
  webmailDomain: string
  cryptpadDomain: string
}

export function LogoutClient({ challenge, fromExternalSSO, webmailDomain, cryptpadDomain }: Props) {
  const t = useTranslations("logout")
  const tClose = useTranslations("closeWindow")
  const tErr = useTranslations("errors")

  const [loading, setLoading] = useState(false)
  const [closed, setClosed] = useState(false)
  const [error, setError] = useState("")
  const autoStarted = useRef(false)

  async function callApi(submit: "Yes" | "No") {
    try {
      const res = await postJson("/api/logout", { challenge, fromExternalSSO, submit })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      if (data.action === "close") {
        setClosed(true)
        setLoading(false)
        return
      }
      if (data.redirect_to) window.location.href = data.redirect_to
    } catch (err) {
      console.error(err)
      setError(tErr("generic"))
      setLoading(false)
    }
  }

  async function startLogout() {
    setLoading(true)
    setError("")
    try {
      await logoutFromBridges([
        { name: "Webmail", origin: webmailDomain },
        { name: "CryptPad", origin: cryptpadDomain },
      ])
    } catch (err) {
      console.error("error when propagating logout:", err)
    }
    await callApi("Yes")
  }

  async function cancel() {
    setLoading(true)
    await callApi("No")
  }

  // Le webmail peut demander une déconnexion directe via ce flag
  useEffect(() => {
    if (autoStarted.current) return
    if (localStorage.getItem("force_logout") === "true") {
      autoStarted.current = true
      localStorage.removeItem("force_logout")
      void startLogout()
    }
  }, [])

  if (closed) {
    return (
      <Card>
        <div className="px-8 py-10 text-center space-y-3">
          <h1 className="text-xl font-semibold text-foreground">{tClose("title")}</h1>
          <p className="text-sm text-muted-foreground">{tClose("subtitle")}</p>
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader
        icon={<LogoutIcon className="w-8 h-8" />}
        tone="destructive"
        title={t("title")}
        subtitle={loading ? t("progress") : t("subtitle")}
      />
      <div className="px-8 pb-8 space-y-3">
        <ErrorAlert message={error} />
        <button type="button" onClick={startLogout} disabled={loading} className={destructiveBtnCls}>
          <div className="flex items-center gap-2">
            {loading ? (
              <>
                <Spinner className="h-4 w-4 text-white" />
                <span>{t("progress")}</span>
              </>
            ) : (
              <>
                <LogoutIcon className="w-4 h-4" />
                <span>{t("confirm")}</span>
              </>
            )}
          </div>
        </button>
        <button type="button" onClick={cancel} disabled={loading} className={ghostBtnCls}>
          {t("cancel")}
        </button>
      </div>
    </Card>
  )
}
