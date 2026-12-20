"use client"

import { useEffect, useState } from "react"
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
  apiUrl: string
  hint?: string
  validationChain?: string
  isPreFilled?: boolean
  initialError?: string
}

type UsernameStatus = "idle" | "checking" | "available" | "taken" | "error"

type RecoveryStepState = {
  username: string
  words: string[]
  redirectTo: string
}

export function RegisterForm({
  apiUrl,
  hint = "",
  validationChain: defaultTemp = "",
  isPreFilled = false,
  initialError = "",
}: Props) {
  const t = useTranslations("init")

  const [username, setUsername] = useState(hint)
  const [validationChain, setValidationChain] = useState(defaultTemp)
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState(initialError)
  const [loading, setLoading] = useState(false)
  const [recoveryStep, setRecoveryStep] = useState<RecoveryStepState | null>(null)

  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>("idle")

  useEffect(() => {
    if (isPreFilled) {
      setUsernameStatus("idle")
      return
    }

    const cleanUsername = username.trim().toLowerCase()
    if (!cleanUsername || cleanUsername.length < 3) {
      setUsernameStatus("idle")
      return
    }

    const controller = new AbortController()
    setUsernameStatus("checking")

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${apiUrl}/api/auth/check`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: cleanUsername }),
          signal: controller.signal,
        })

        if (!res.ok) {
          setUsernameStatus("error")
          return
        }

        const data: { exists?: boolean } = await res.json()
        setUsernameStatus(data.exists ? "taken" : "available")
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setUsernameStatus("error")
        }
      }
    }, 300)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [username, isPreFilled, apiUrl])

  const serverError = (code?: string) => {
    switch (code) {
      case "invalid_credentials":
        return t("errors.invalidToken")
      case "required":
        return t("errors.required")
      case "username_taken":
        return t("errors.usernameTaken")
      default:
        return t("errors.generic")
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError("")

    const cleanUsername = username.trim().toLowerCase()
    if (!cleanUsername || !validationChain || !newPassword) return setError(t("errors.required"))
    if (usernameStatus === "taken") return setError(serverError("username_taken"))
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

      const recoveryBundle = await createRecoveryBundle(newPassword)

      const res = await postJson("/api/register", {
        username: cleanUsername,
        validationChain,
        opaqueRegistrationRecord: registrationRecord,
        recoveryKeys: recoveryBundle.entries,
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        if (data.error === "username_taken") {
          setUsernameStatus("taken")
        }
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

  const isSubmitDisabled = loading || usernameStatus === "taken" || usernameStatus === "checking"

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
                  <div className="relative">
                    <input
                      type="text"
                      id="username"
                      name="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      autoComplete="username"
                      className={`${inputCls} pr-10`}
                    />

                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                      {usernameStatus === "checking" && <Spinner className="w-4 h-4 text-gray-400" />}

                      {usernameStatus === "available" && (
                        <svg
                          className="h-5 w-5 text-green-600"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-label="Available"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}

                      {usernameStatus === "taken" && (
                        <svg
                          className="h-5 w-5 text-red-600"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-label="Already taken"
                        >
                          <path
                            fillRule="evenodd"
                            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                  </div>
                )}

                {!isPreFilled && usernameStatus === "taken" && (
                  <p className="text-xs text-red-600">{serverError("username_taken")}</p>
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
              <button type="submit" disabled={isSubmitDisabled} className={primaryBtnCls}>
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