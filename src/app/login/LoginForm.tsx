"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { processSecret, sendSecretToWebmailBridge } from "@/lib/client/crypto"
import { hashPassword, loadOpaque, postJson } from "@/lib/client/auth"
import { LockIcon, LoginIcon } from "@/components/icons"
import {
  Card,
  CardHeader,
  ErrorAlert,
  ghostBtnCls,
  inputCls,
  labelCls,
  primaryBtnCls,
} from "@/components/ui"

type Props = {
  challenge: string
  hint?: string
  webmailDomain: string
  initialError?: string
}

export function LoginForm({ challenge, hint = "", webmailDomain, initialError = "" }: Props) {
  const t = useTranslations("login")
  const tErr = useTranslations("errors")

  const [username, setUsername] = useState(hint)
  const [password, setPassword] = useState("")
  const [error, setError] = useState(initialError)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const user = username.trim()
      const opaque = await loadOpaque()
      const hashed = await hashPassword(password, user)

      // KE1 -> KE2
      const { startLoginRequest, clientLoginState } = opaque.client.startLogin({ password: hashed })
      const initRes = await postJson("/api/login/opaque/init", { username: user, startLoginRequest })
      if (!initRes.ok) throw new Error("OPAQUE challenge failed")
      const { sessionId, loginResponse } = await initRes.json()

      // KE2 -> KE3 (échoue ici si le mot de passe est faux)
      const result = opaque.client.finishLogin({ clientLoginState, loginResponse, password: hashed })
      if (!result) {
        setError(t("invalidCredentials"))
        setLoading(false)
        return
      }

      // Secret chiffré pour le webmail (jamais le mot de passe en clair côté serveur)
      const { ciphertextHex, ivHex, seedHex } = await processSecret(password)
      const secretId = crypto.randomUUID()
      const loginToken = crypto.randomUUID()
      if (webmailDomain) {
        await sendSecretToWebmailBridge(webmailDomain, secretId, seedHex, ivHex, loginToken)
      }
      setPassword("")

      const res = await postJson("/api/login", {
        challenge,
        username: user,
        opaqueSessionId: sessionId,
        opaqueKe3: result.finishLoginRequest,
        secret: ciphertextHex,
        secretId,
        loginToken,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Login failed")

      window.location.href = data.redirect_to
    } catch (err) {
      console.error(err)
      setError(t("invalidCredentials"))
      setLoading(false)
    }
  }

  async function onDeny() {
    setLoading(true)
    setError("")
    try {
      const res = await postJson("/api/login/deny", { challenge })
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
        subtitle={t("subtitle")}
        titleId="login-title"
      />

      <div className="px-8 pb-8">
        <ErrorAlert message={error} />

        <form onSubmit={onSubmit} className="space-y-5">
          <fieldset className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="username" className={labelCls}>
                {t("username")}
              </label>
              <input
                type="text"
                id="username"
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
                disabled={loading}
                className={inputCls}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className={labelCls}>
                {t("password")}
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                disabled={loading}
                className={inputCls}
              />
            </div>
          </fieldset>

          <div className="space-y-3 pt-1">
            <button type="submit" id="accept" disabled={loading} className={primaryBtnCls}>
              <div className="flex items-center gap-2">
                <LoginIcon className="w-4 h-4" />
                <span>{loading ? t("progress") : t("submit")}</span>
              </div>
            </button>

            <button type="button" id="reject" disabled={loading} onClick={onDeny} className={ghostBtnCls}>
              {t("denyAccess")}
            </button>
          </div>
        </form>
      </div>
    </Card>
  )
}
