"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { postJson } from "@/lib/client/auth"

const DB_NAME = "AurionAuth"
const AURION_STORE = "keys"
const KEY = "token"

// Le token d'API Core est stocké par le webmail dans IndexedDB (même origine que le SSO via le bridge)
function getTokenFromIndexedDB(): Promise<string | null> {
  return new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME)
    req.onerror = () => resolve(null)
    req.onsuccess = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(AURION_STORE)) {
        db.close()
        return resolve(null)
      }
      const getReq = db.transaction(AURION_STORE, "readonly").objectStore(AURION_STORE).get(KEY)
      getReq.onsuccess = () => {
        db.close()
        resolve((getReq.result as string | undefined) || null)
      }
      getReq.onerror = () => {
        db.close()
        resolve(null)
      }
    }
  })
}

export function LogoutAllClient() {
  const t = useTranslations("logoutG")
  const [error, setError] = useState("")
  const ran = useRef(false) // évite le double appel en StrictMode (le 2e serait un 401)

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    ;(async () => {
      try {
        const token = await getTokenFromIndexedDB()
        const res = await postJson("/api/logout/all", { token: token || "" })
        const data = await res.json()
        if (!res.ok || data.error) throw new Error(data.error)
        if (data.redirect_to) window.location.href = data.redirect_to
      } catch (err) {
        console.error(err)
        setError(err instanceof Error ? err.message : String(err))
      }
    })()
  }, [])

  return (
    <div className="w-full max-w-md bg-background border border-border/60 rounded-2xl shadow-xl shadow-black/5 dark:shadow-black/20 p-6 space-y-6">
      <div className="flex flex-col space-y-1.5 text-center">
        <h3 className="text-2xl font-semibold tracking-tight text-foreground">{t("title")}</h3>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      {error ? (
        <div className="p-3 rounded-xl border border-destructive/20 bg-destructive/5 text-destructive text-sm text-center">
          {error}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-6 space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      )}
    </div>
  )
}
