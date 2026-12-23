"use client"

import { useState, type FormEvent } from "react"
import { useLocale, useTranslations } from "next-intl"
import { Card, CardHeader, ErrorAlert, labelCls, inputCls, primaryBtnCls } from "@/components/ui"
import { Spinner } from "@/components/icons"
import {
  executeContactRecovery,
  InvalidCredentialsError,
  readValidLoginChallenge,
} from "@/lib/client/recovery/user"
import type { TrustedUserRecoveryWaiting } from "@/lib/client/recovery/types"

interface RecoveryContactPageProps {
  webmailDomain: string
  mailDomain?: string
}

type RecoveryStatusState =
  | { kind: "idle" }
  | { kind: "waiting"; waiting: TrustedUserRecoveryWaiting }
  | { kind: "not_found" }
  | { kind: "recovered" }

function formatAvailableAt(isoDate: string, locale: string): string {
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "full",
    timeStyle: "short",
  }).format(parsed)
}

export default function RecoveryContactPage({ webmailDomain }: RecoveryContactPageProps) {
  const t = useTranslations("recovery.contact")
  const locale = useLocale()

  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [yourUsername, setYourUsername] = useState("")
  const [yourPassword, setYourPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<RecoveryStatusState>({ kind: "idle" })

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setStatus({ kind: "idle" })

    const cleanUsername = username.trim()
    const cleanYourUsername = yourUsername.trim()

    if (!cleanUsername || !cleanYourUsername) {
      setError("Veuillez saisir les identifiants requis.")
      return
    }

    setLoading(true)
    try {
      const challenge = readValidLoginChallenge()
      const outcome = await executeContactRecovery({
        challenge,
        targetUsername: cleanUsername,
        targetNewPassword: password,
        contactUsername: cleanYourUsername,
        contactPassword: yourPassword,
        webmailDomain,
      })

      if (outcome.status === "waiting") {
        setStatus({ kind: "waiting", waiting: outcome.waiting })
        return
      }

      if (outcome.status === "not_found") {
        setStatus({ kind: "not_found" })
        setError(t("notFoundError"))
        return
      }

      setStatus({ kind: "recovered" })
      if (outcome.redirectTo) {
        window.location.assign(outcome.redirectTo)
      }
    } catch (err) {
      if (err instanceof InvalidCredentialsError) {
        setError(t("invalidCredentials"))
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Can't recover account. Please contact your admin if you believe this is an error.",
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center p-4 sm:p-6">
      <Card>
        <CardHeader
          title={t("title")}
          subtitle={t("subtitle")}
          titleId="recovery-words-title"
          spin={loading}
        />

        <div className="space-y-4 px-6 pb-6 sm:px-8 sm:pb-8">
          <ErrorAlert message={error ?? ""} />

          {status.kind === "waiting" && (
            <div
              role="status"
              className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-950 dark:text-amber-100"
            >
              <p className="font-semibold">
                {t("waitingForRecovery")}
              </p>
              <p className="mt-1 text-amber-900/90 dark:text-amber-200/90">
                {status.waiting.message}
              </p>
              <p className="mt-2 text-xs font-medium text-amber-900 dark:text-amber-200">
                {t("availableAt")} :{" "}
                <time dateTime={status.waiting.available_at} className="underline underline-offset-2">
                  {formatAvailableAt(status.waiting.available_at, locale)}
                </time>
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <fieldset disabled={loading} className="space-y-3">
              <section className="rounded-xl border border-primary  p-4 sm:p-5 ">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-background">
                      1
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {t("yourAccount")}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        {t("yourAccountDescription")}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="yourUsername" className={labelCls}>
                      {t("yourUsername")}
                    </label>
                    <input
                      id="yourUsername"
                      type="text"
                      value={yourUsername}
                      onChange={(e) => setYourUsername(e.target.value)}
                      required
                      autoComplete="username"
                      className={inputCls}
                      placeholder="ex: bob"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="yourPassword" className={labelCls}>
                      {t("yourPassword")}
                    </label>
                    <input
                      id="yourPassword"
                      type="password"
                      value={yourPassword}
                      onChange={(e) => setYourPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      className={inputCls}
                      placeholder="••••••••••••"
                    />
                  </div>
                </div>
              </section>

               <section className="rounded-xl border border-primary  p-4 sm:p-5 ">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-background">
                      2
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-indigo-950 dark:text-indigo-100">
                        {t("accountToRecover")}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        {t("accountToRecoverDescription")}
                      </p>
                    </div>
                  </div>
                 
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="username" className={labelCls}>
                      {t("username")}
                    </label>
                    <input
                      id="username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      autoComplete="username"
                      className={inputCls}
                      placeholder="ex: alice"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="password" className={labelCls}>
                      {t("password")}
                    </label>
                    <input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                      className={inputCls}
                      placeholder="••••••••••••"
                    />
                  </div>
                </div>
              </section>
            </fieldset>

            {status.kind === "recovered" && (
              <p className="rounded-md border border-emerald-600/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
                {t("recoverySuccess")}
              </p>
            )}

            <div className="pt-1">
              <button type="submit" disabled={loading} className={primaryBtnCls}>
                <div className="flex items-center justify-center gap-2">
                  {loading && <Spinner className="h-4 w-4" />}
                  <span>{loading ? t("verifyingAndDecrypting") : t("recoverAccount")}</span>
                </div>
              </button>
            </div>
          </form>
        </div>
      </Card>
    </main>
  )
}