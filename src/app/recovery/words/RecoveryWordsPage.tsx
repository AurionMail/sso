"use client"

import { useState, type ClipboardEvent, type FormEvent } from "react"
import {
  decryptMasterKeyMaterialWithWords,
  importMasterHkdfKey,
  normalizeWords,
  type WordsRecoveryBundle,
} from "@/lib/client/recover"
import { bufferToHex, processSecret, sendSecretToWebmailBridge, sha256Hex } from "@/lib/client/crypto"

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
              await sendSecretToWebmailBridge(webmailDomain, secretId, seedHex, ivHex, loginToken, 'true')
        }

      // send cipher text to webmail with secret ID, to allow redirecting. Before, 
      // get the login challenge from local storage
      const {challenge, date} = JSON.parse(localStorage.getItem("login_challenge") || "{}")
      // if date is older than 30 minutes, ignore it
      if (!challenge || !date || (new Date().getTime() - new Date(date).getTime()) > 30 * 60 * 1000) {
        throw new Error("Expired login challenge.")
      }

      const final = await fetch("/api/recovery/words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: cleanUsername,
          hash: threeWordsHash,
          challenge: challenge,
          loginToken: loginToken,
          secret: ciphertextHex,
          secretId: secretId,
          recoveryKeys: [newRKeyWithPass]
        }),
      })

      const data = await final.json()
      if (!final.ok) throw new Error(data.error || "Login failed")
      window.location.href = data.redirect_to

      // 3. Reconstruction de la CryptoKey HKDF maître
     // const hkdfKey = await importMasterHkdfKey(masterBytes, false)
     // setMasterHkdfKey(hkdfKey)
      setRecovered(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Échec de la récupération.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 p-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Récupération par 15 mots</h1>
        <p className="text-sm text-neutral-500">
          Les 3 premiers mots sont vérifiés côté serveur ; le déchiffrement est local.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <label className="block space-y-1">
          <span className="text-sm font-medium">Identifiant (username)</span>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm"
            placeholder="ex: alice"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Nouveau Mot de passe</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm"
            placeholder="cool password"
          />
        </label>

        <div className="grid grid-cols-3 gap-3">
          {words.map((word, index) => (
            <label key={index} className="flex items-center gap-2 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1.5">
              <span className="w-5 text-xs text-neutral-500">{index + 1}.</span>
              <input
                type="text"
                value={word}
                onChange={(e) => handleWordChange(index, e.target.value)}
                onPaste={(e) => handlePaste(e, index)}
                autoComplete="off"
                spellCheck={false}
                className="w-full bg-transparent text-sm outline-none"
              />
            </label>
          ))}
        </div>

        {error && (
          <p className="rounded-md border border-red-800 bg-red-950/60 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-white px-4 py-2 text-sm font-medium text-black disabled:opacity-50"
        >
          {loading ? "Vérification et déchiffrement..." : "Récupérer la clé maître"}
        </button>
      </form>
    </main>
  )
}