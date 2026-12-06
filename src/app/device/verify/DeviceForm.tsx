"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { postJson } from "@/lib/client/auth"
import { KeyIcon } from "@/components/icons"
import { Card, CardHeader, ErrorAlert, inputCls, labelCls, primaryBtnCls } from "@/components/ui"

export function DeviceForm({ challenge, userCode }: { challenge: string; userCode: string }) {
  const t = useTranslations("device")
  const tErr = useTranslations("errors")
  const [code, setCode] = useState(userCode)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")
    try {
      const res = await postJson("/api/device/verify", { challenge, code })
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
      <CardHeader icon={<KeyIcon className="w-8 h-8" />} title={t("title")} subtitle={t("subtitle")} />
      <div className="px-8 pb-8">
        <ErrorAlert message={error} />
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="code" className={labelCls}>
              {t("code")}
            </label>
            <input
              id="code"
              name="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              autoComplete="off"
              disabled={loading}
              className={inputCls}
            />
          </div>
          <button type="submit" disabled={loading} className={primaryBtnCls}>
            {t("submit")}
          </button>
        </form>
      </div>
    </Card>
  )
}
