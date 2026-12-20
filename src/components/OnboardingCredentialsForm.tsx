"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { postJson } from "@/lib/client/auth"
import { registerOpaqueAndRecovery } from "@/lib/client/opaque-registration"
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

type RecoveryStepState = {
  username: string
  words: string[]
  redirectTo: string
}

type Props = {
  hint?: string
  initialSecret?: string
  secretFieldName: "tempPassword" | "validationChain"
  secretLabel: string
  secretAutoComplete?: string
  secretInputType?: "password" | "text"
  submitEndpoint: "/api/init" | "/api/register"
  payloadSecretKey: "tempPassword" | "validationChain"
  isPreFilled?: boolean
  initialError?: string
  blockSubmit?: boolean
  usernameSlot?: React.ReactNode
  extraUsernameMessage?: React.ReactNode
  mapServerError: (code: string | undefined, t: ReturnType<typeof useTranslations<"init">>) => string
  onUsernameChange?: (value: string) => void
  onServerErrorCode?: (code?: string) => void
  requireDifferentFromSecret?: boolean
  username?: string
}

export function OnboardingCredentialsForm({
  hint = "",
  initialSecret = "",
  secretFieldName,
  secretLabel,
  secretAutoComplete,
  secretInputType = "password",
  submitEndpoint,
  payloadSecretKey,
  isPreFilled = false,
  initialError = "",
  blockSubmit = false,
  usernameSlot,
  extraUsernameMessage,
  mapServerError,
  onUsernameChange,
  onServerErrorCode,
  username: controlledUsername,
  requireDifferentFromSecret = false,
}: Props) {
  const t = useTranslations("init")

  const [internalUsername, setInternalUsername] = useState(hint)
  const username = controlledUsername ?? internalUsername

  const [secret, setSecret] = useState(initialSecret)
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState(initialError)
  const [loading, setLoading] = useState(false)
  const [recoveryStep, setRecoveryStep] = useState<RecoveryStepState | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError("")
    console.log("Submitting with", { username, secret, newPassword, confirmPassword })
    const cleanUsername = username.trim().toLowerCase()
    if (!cleanUsername || !secret || !newPassword) return setError(t("errors.required"))
    if (blockSubmit) return setError(mapServerError("username_taken", t))
    if (newPassword !== confirmPassword) return setError(t("errors.mismatch"))
    if (requireDifferentFromSecret && secret === newPassword) return setError(t("errors.samePassword"))

    setLoading(true)
    try {
      const { registrationRecord, recoveryBundle } = await registerOpaqueAndRecovery({
        username: cleanUsername,
        password: newPassword,
        cryptoErrorMessage: t("errors.crypto"),
      })

      const res = await postJson(submitEndpoint, {
        username: cleanUsername,
        [payloadSecretKey]: secret,
        opaqueRegistrationRecord: registrationRecord,
        recoveryKeys: recoveryBundle.entries,
      })
      const data = await res.json()

      if (!res.ok || !data.success) {
        onServerErrorCode?.(data.error)
        setError(mapServerError(data.error, t))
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
                  usernameSlot ?? (
                    <input
                      type="text"
                      id="username"
                      name="username"
                      value={username}
                      onChange={(e) => {
                        setInternalUsername(e.target.value)
                        onUsernameChange?.(e.target.value)
                      }}
                      required
                      autoComplete="username"
                      className={inputCls}
                    />
                  )
                )}
                {extraUsernameMessage}
              </div>

              {!isPreFilled && (
                <div className="space-y-1.5">
                  <label htmlFor={secretFieldName} className={labelCls}>
                    {secretLabel}
                  </label>
                  <input
                    type={secretInputType}
                    id={secretFieldName}
                    value={secret}
                    onChange={(e) => setSecret(e.target.value)}
                    required
                    autoComplete={secretAutoComplete}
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
              <button type="submit" disabled={loading || blockSubmit} className={primaryBtnCls}>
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