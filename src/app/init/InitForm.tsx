"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { hashPassword, loadOpaque, postJson } from "@/lib/client/auth"
import { RecoveryWordsStep } from "@/components/RecoveryWordsStep"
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
import { createRecoveryBundle } from "@/lib/client/recovery/recovery"

type Props = {
  hint?: string
  tempPassword?: string
  isPreFilled?: boolean
  initialError?: string
}

type RecoveryStepState = {
  username: string
  words: string[]
  redirectTo: string
}

export function InitForm({ hint = "", tempPassword: defaultTemp = "", isPreFilled = false, initialError = "" }: Props) {
  const t = useTranslations("init")

  const [username, setUsername] = useState(hint)
  const [tempPassword, setTempPassword] = useState(defaultTemp)
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState(initialError)
  const [loading, setLoading] = useState(false)
  const [recoveryStep, setRecoveryStep] = useState<RecoveryStepState | null>(null)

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
    if (!cleanUsername || !tempPassword || !newPassword) return setError(t("errors.required"))
    if (newPassword !== confirmPassword) return setError(t("errors.mismatch"))
    if (tempPassword === newPassword) return setError(t("errors.samePassword"))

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

      const recoveryBundle = await createRecoveryBundle(newPassword)

      const res = await postJson("/api/init", {
        username: cleanUsername,
        tempPassword,
        opaqueRegistrationRecord: registrationRecord,
        recoveryKeys: recoveryBundle.entries,
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(serverError(data.error))
        setLoading(false)
        return
      }

      setRecoveryStep({
        username: cleanUsername,
        words: recoveryBundle.recoveryWords,
        redirectTo: data.redirect_to,
      })
      setLoading(false)
    } catch (err) {
      console.error("Init crypto error:", err)
      setError(err instanceof Error && err.message ? err.message : t("errors.crypto"))
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader icon={<KeyIcon className="w-8 h-8" />} title={t("title")} subtitle={t("subtitle")} />

      <div className="px-8 pb-8">
        <ErrorAlert message={error} />

        {recoveryStep ? (
          <RecoveryWordsStep
            username={recoveryStep.username}
            words={recoveryStep.words}
            redirectTo={recoveryStep.redirectTo}
          />
        ) : (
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
                  <label htmlFor="tempPassword" className={labelCls}>
                    {t("tempPassword")}
                  </label>
                  <input
                    type="password"
                    id="tempPassword"
                    value={tempPassword}
                    onChange={(e) => setTempPassword(e.target.value)}
                    required
                    autoComplete="current-password"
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
        )}
      </div>
    </Card>
  )
}