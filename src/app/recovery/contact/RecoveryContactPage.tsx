"use client"

import { useState, type FormEvent } from "react"
import { useTranslations } from "next-intl"
import { Card, CardHeader, ErrorAlert, labelCls, inputCls, primaryBtnCls } from "@/components/ui"
import { Spinner } from "@/components/icons"
import {
  executeContactRecovery,
  InvalidCredentialsError,
  readValidLoginChallenge,
} from "@/lib/client/recovery/user"

interface RecoveryContactPageProps {
  webmailDomain: string
  mailDomain?: string
}

export default function RecoveryContactPage({ webmailDomain }: RecoveryContactPageProps) {
  const t = useTranslations("recovery.contact")

  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [yourUsername, setYourUsername] = useState("")
  const [yourPassword, setYourPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recovered, setRecovered] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setRecovered(false)

    const cleanUsername = username.trim()
    const cleanYourUsername = yourUsername.trim()

    if (!cleanUsername || !cleanYourUsername) {
      setError("Veuillez saisir les identifiants requis.")
      return
    }

    setLoading(true)
    try {
      const challenge = readValidLoginChallenge()
      const redirectTo = await executeContactRecovery({
        challenge,
        targetUsername: cleanUsername,
        targetNewPassword: password,
        contactUsername: cleanYourUsername,
        contactPassword: yourPassword,
        webmailDomain,
      })

      setRecovered(true)
      if (redirectTo) {
        window.location.assign(redirectTo)
      }
    } catch (err) {
      if (err instanceof InvalidCredentialsError) {
        setError(t("invalidCredentials"))
      } else {
        setError(err instanceof Error ? err.message : "Échec de la récupération.")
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

        <div className="px-6 pb-6 sm:px-8 sm:pb-8">
          <ErrorAlert message={error ?? ""} />

          <form onSubmit={handleSubmit} className="space-y-5">
            <fieldset disabled={loading} className="space-y-3">
              {/* SECTION 1 : CONTACT DE CONFIANCE */}
              <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-700/80 dark:bg-slate-800/40">
                <div className="mb-4 flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
                    1
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                       {t("yourAccount")}
                      </h2>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {t("yourAccountDescription")}
                    </p>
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

              {/* CONNECTEUR VISUEL */}
              <div className="flex justify-center" aria-hidden="true">
                <div className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500">
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 5v14" />
                    <path d="m19 12-7 7-7-7" />
                  </svg>
                </div>
              </div>

              <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-700/80 dark:bg-slate-800/40">
                <div className="mb-4 flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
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

            {recovered && (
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