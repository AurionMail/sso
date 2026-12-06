"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { postJson } from "@/lib/client/auth"
import { LockIcon } from "@/components/icons"
import { Card, CardHeader, ErrorAlert, ghostBtnCls, primaryBtnCls } from "@/components/ui"

type Props = { challenge: string; scopes: string[]; user: string; clientName: string }

export function ConsentForm({ challenge, scopes, user, clientName }: Props) {
  const t = useTranslations("consent")
  const tErr = useTranslations("errors")

  const [granted, setGranted] = useState<string[]>(scopes)
  const [remember, setRemember] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const toggle = (scope: string) =>
    setGranted((g) => (g.includes(scope) ? g.filter((s) => s !== scope) : [...g, scope]))

  async function send(submit: "allow" | "deny") {
    setLoading(true)
    setError("")
    try {
      const res = await postJson("/api/consent", { challenge, submit, grantScope: granted, remember })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      window.location.href = data.redirect_to
    } catch (err) {
      console.error(err)
      setError(tErr("generic"))
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader
        icon={<LockIcon className="w-8 h-8" />}
        title={t("title")}
        subtitle={t("subtitle", { client: clientName })}
      />
      <div className="px-8 pb-8 space-y-5">
        <ErrorAlert message={error} />

        {user ? <p className="text-xs text-muted-foreground text-center">{t("user", { user })}</p> : null}

        {scopes.length > 0 ? (
          <fieldset className="space-y-2" disabled={loading}>
            <legend className="text-sm font-medium text-foreground mb-2">{t("scopes")}</legend>
            {scopes.map((scope) => (
              <label key={scope} className="flex items-center gap-3 text-sm text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={granted.includes(scope)}
                  onChange={() => toggle(scope)}
                  className="h-4 w-4 accent-primary"
                />
                <span>{scope}</span>
              </label>
            ))}
          </fieldset>
        ) : null}

        <label className="flex items-center gap-3 text-sm text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            disabled={loading}
            className="h-4 w-4 accent-primary"
          />
          <span>{t("remember")}</span>
        </label>

        <div className="space-y-3 pt-1">
          <button type="button" disabled={loading} onClick={() => send("allow")} className={primaryBtnCls}>
            {loading ? t("progress") : t("allow")}
          </button>
          <button type="button" disabled={loading} onClick={() => send("deny")} className={ghostBtnCls}>
            {t("deny")}
          </button>
        </div>
      </div>
    </Card>
  )
}
