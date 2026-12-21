"use client"

import { useState, type ClipboardEvent, type FormEvent } from "react"
import { decryptMasterKeyMaterialWithWords } from "@/lib/client/recovery/recover"
import { bufferToHex, processSecret, sendSecretToWebmailBridge, sha256Hex } from "@/lib/client/crypto"
import { normalizeWords } from "@/lib/client/recovery/kdf"
import { WordsRecoveryBundle } from "@/lib/client/recovery/types"
import { Card, CardHeader, ErrorAlert, labelCls, inputCls, primaryBtnCls } from "@/components/ui"
import { LockIcon, Spinner } from "@/components/icons"

const WORD_COUNT = 15

export default function RecoveryWordsPage({webmailDomain}: {webmailDomain: string}) {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [words, setWords] = useState<string[]>(() => Array(WORD_COUNT).fill(""))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recovered, setRecovered] = useState(false)

  const handleWordChange = (index: number, value: string) => {
    setWords((prev) => {
      const next = [...prev]
      next[index] = value
      return next
    })
  }

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>, startIndex: number) => {
    const text = e.clipboardData.getData("text")
    const parts = text.trim().split(/\s+/).filter(Boolean)
    if (parts.length <= 1) return

    e.preventDefault()
    setWords((prev) => {
      const next = [...prev]
      for (let i = 0; i < parts.length && startIndex + i < WORD_COUNT; i++) {
        next[startIndex + i] = parts[i].toLowerCase()
      }
      return next
    })
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setRecovered(false)

    const cleanUsername = username.trim()
    const normalized = normalizeWords(words)

    if (!cleanUsername) {
      setError("Veuillez saisir votre identifiant.")
      return
    }
    if (normalized.some((w) => !w)) {
      setError("Veuillez remplir les 15 mots de récupération.")
      return
    }

    setLoading(true)
    try {
      // 1. Hash des 3 premiers mots pour vérification serveur + récupération du bundle
      const threeWordsHash = await sha256Hex(normalized.slice(0, 3).join(" "))

      const res = await fetch("/api/recovery/words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: cleanUsername,
          hash: threeWordsHash,
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.error || "Mots ou identifiant invalides.")
      }

      const bundle = (await res.json()) as WordsRecoveryBundle

      // 2. Déchiffrement côté client (R puis clé maître)
      const {masterBytes, newRKeyWithPass} = await decryptMasterKeyMaterialWithWords(normalized, bundle, password)
      const secretObject = JSON.stringify({secret : bufferToHex(masterBytes), threeWordsHash: threeWordsHash, newPassword: password})

      const { ciphertextHex, ivHex, seedHex } = await processSecret(secretObject)
      const secretId = crypto.randomUUID()
      const loginToken = crypto.randomUUID()

      if (webmailDomain) {
        await sendSecretToWebmailBridge(webmailDomain, secretId, seedHex, ivHex, loginToken, "true")
      }

      const { challenge, date } = JSON.parse(localStorage.getItem("login_challenge") || "{}")
      if (!challenge || !date || new Date().getTime() - new Date(date).getTime() > 30 * 60 * 1000) {
        throw new Error("Expired login challenge.")
      }

      const final = await fetch("/api/recovery/words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: cleanUsername,
          hash: threeWordsHash,
          challenge,
          loginToken,
          secret: ciphertextHex,
          secretId,
          recoveryKeys: [newRKeyWithPass],
        }),
      })

      const data = await final.json()
      if (!final.ok) throw new Error(data.error || "Login failed")
      window.location.href = data.redirect_to


      setRecovered(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Échec de la récupération.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center p-4 sm:p-6">
      <Card>
        <CardHeader
          icon={<LockIcon className="h-8 w-8" />}
          title="Récupération par 15 mots"
          subtitle="Les 3 premiers mots sont vérifiés côté serveur ; le déchiffrement est local."
          titleId="recovery-words-title"
        />

        <div className="px-6 pb-6 sm:px-8 sm:pb-8">
          <ErrorAlert message={error ?? ""} />

          <form onSubmit={handleSubmit} className="space-y-5">
            <fieldset className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="username" className={labelCls}>
                  Identifiant (username)
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="username"
                  className={inputCls}
                  placeholder="ex: alice"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className={labelCls}>
                  Nouveau mot de passe
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="new-password"
                  className={inputCls}
                  placeholder="••••••••••••"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={labelCls}>Mots de récupération</span>
                  
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {words.map((word, index) => (
                    <label
                      key={index}
                      className="flex items-center gap-2 rounded-md border border-border/60 bg-muted/40  px-2.5 py-1.5 text-neutral-900 transition-colors focus-within:border-neutral-900 focus-within:ring-1 focus-within:ring-neutral-900 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-100 dark:focus-within:border-neutral-300 dark:focus-within:ring-neutral-300"
                    >
                      <span className="w-5 shrink-0 select-none text-xs font-medium text-neutral-500 dark:text-neutral-400">
                        {index + 1}.
                      </span>
                      <input
                        type="text"
                        value={word}
                        onChange={(e) => handleWordChange(index, e.target.value)}
                        onPaste={(e) => handlePaste(e, index)}
                        disabled={loading}
                        autoComplete="off"
                        spellCheck={false}
                        aria-label={`Mot de récupération ${index + 1}`}
                        className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400 dark:placeholder:text-neutral-600 text-foreground"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </fieldset>

            {recovered && (
              <p className="rounded-md border border-emerald-600/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
                Clé maître récupérée, redirection en cours...
              </p>
            )}

            <div className="pt-1">
              <button type="submit" disabled={loading} className={primaryBtnCls}>
                <div className="flex items-center justify-center gap-2">
                  {loading && <Spinner className="h-4 w-4" />}
                  <span>
                    {loading ? "Vérification et déchiffrement..." : "Récupérer le compte"}
                  </span>
                </div>
              </button>
            </div>
          </form>
        </div>
      </Card>
    </main>
  )
}