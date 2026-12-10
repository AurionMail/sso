"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { hashPassword, loadOpaque, postJson } from "@/lib/client/auth"
import { CheckBadgeIcon, KeyIcon, Spinner } from "@/components/icons"
import {
  Card,
  CardHeader,
  ErrorAlert,
  inputCls,
  inputReadonlyCls,
  labelCls,
  primaryBtnCls,
} from "@/components/ui"

type Props = {
  hint?: string
  validationChain?: string
  isPreFilled?: boolean
  initialError?: string
}

export function RegisterForm({ hint = "", validationChain: defaultTemp = "", isPreFilled = false, initialError = "" }: Props) {
  const t = useTranslations("init")

  const [username, setUsername] = useState(hint)
  const [validationChain, setValidationChain] = useState(defaultTemp)
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState(initialError)
  const [loading, setLoading] = useState(false)

  const serverError = (code?: string) => {
    switch (code) {
      case "invalid_credentials":
        return t("errors.invalidCredentials")
      case "required":
        return t("errors.required")
      default:
        return t("errors.generic")
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError("")

    const cleanUsername = username.trim().toLowerCase()
    if (!cleanUsername || !validationChain || !newPassword) return setError(t("errors.required"))
    if (newPassword !== confirmPassword) return setError(t("errors.mismatch"))

    setLoading(true)
    try {
      const opaque = await loadOpaque()
      const hashed = await hashPassword(newPassword, cleanUsername)

      const { registrationRequest, clientRegistrationState } = opaque.client.startRegistration({
        password: hashed,
      })
      const startRes = await postJson("/api/init/start", { username: cleanUsername, registrationRequest })
      if (!startRes.ok) throw new Error(t("errors.crypto"))
      const { registrationResponse } = await startRes.json()

      const { registrationRecord } = opaque.client.finishRegistration({
        clientRegistrationState,
        registrationResponse,
        password: hashed,
      })

      const res = await postJson("/api/register", {
        username: cleanUsername,
        validationChain,
        opaqueRegistrationRecord: registrationRecord,
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(serverError(data.error))
        setLoading(false)
        return
      }
      window.location.href = data.redirect_to
    } catch (err) {
      console.error("Init crypto error:", err)
      setError(err instanceof Error && err.message ? err.message : t("errors.crypto"))
      setLoading(false)
    }
  }
  if(process.env.ALLOW_REGISTERING_WITH_VALIDATION_CHAIN !== "true") {
    return (
      <Card>
        <CardHeader icon={<KeyIcon className="w-8 h-8" />} title={t("title")} subtitle={t("subtitle")} />
        <div className="px-8 pb-8">
          <ErrorAlert message={t("errors.registrationDisabled")} />
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader icon={<KeyIcon className="w-8 h-8" />} title={t("title")} subtitle={t("subtitle")} />

      <div className="px-8 pb-8">
        <ErrorAlert message={error} />

        <form onSubmit={onSubmit} className="space-y-4">
          <fieldset className="space-y-4" disabled={loading}>
            <div className="space-y-1.5">
              <label htmlFor="username" className={labelCls}>
                {t("username")}
              </label>
              {isPreFilled ? (
                <input
                  type="text"
                  id="username"
                  value={username}
                  readOnly
                  tabIndex={-1}
                  className={inputReadonlyCls}
                />
              ) : (
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                  className={inputCls}
                />
              )}
            </div>

            {!isPreFilled && (
              <div className="space-y-1.5">
                <label htmlFor="validationChain" className={labelCls}>
                  {t("validationChain")}
                </label>
                <input
                  type="text"
                  id="validationChain"
                  value={validationChain}
                  onChange={(e) => setValidationChain(e.target.value)}
                  required
                  className={inputCls}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="newPassword" className={labelCls}>
                {t("newPassword")}
              </label>
              <input
                type="password"
                id="newPassword"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                autoComplete="new-password"
                className={inputCls}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="confirmPassword" className={labelCls}>
                {t("confirmPassword")}
              </label>
              <input
                type="password"
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
                className={inputCls}
              />
            </div>
          </fieldset>

          <div className="space-y-3 pt-3">
            <button type="submit" disabled={loading} className={primaryBtnCls}>
              <div className="flex items-center gap-2">
                {loading ? (
                  <>
                    <Spinner />
                    <span>{t("progress")}</span>
                  </>
                ) : (
                  <>
                    <CheckBadgeIcon className="w-4 h-4" />
                    <span>{t("submit")}</span>
                  </>
                )}
              </div>
            </button>
          </div>
        </form>
      </div>
    </Card>
  )
}
