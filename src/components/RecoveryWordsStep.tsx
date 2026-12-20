"use client"

import { useState } from "react"
import { primaryBtnCls } from "@/components/ui"
import { CheckCircleIcon } from "./icons"
import { useTranslations } from "next-intl"
import { downloadRecoveryPdf } from "@/lib/client/recovery/recovery"

type Props = {
  username: string
  words: string[]
  redirectTo: string
}

export function RecoveryWordsStep({ username, words, redirectTo }: Props) {
  const t = useTranslations("recovery")
  const [confirmed, setConfirmed] = useState(false)
  const [downloaded, setDownloaded] = useState(false)

  const handleDownload = () => {
    downloadRecoveryPdf(username, words)
    setDownloaded(true)
  }

  return (
    <div className="space-y-5">
      <div
        className="p-3.5 rounded-xl border border-amber-500/25 bg-amber-500/10 flex items-start gap-3"
        role="note"
      >
        <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
          {t("note")}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 rounded-xl border border-border/60 bg-muted/40 p-4 font-mono text-sm">
        {words.map((word, idx) => (
          <div
            key={`${word}-${idx}`}
            className="flex items-center gap-2 rounded-lg border border-border/40 bg-background/70 px-2.5 py-1.5"
          >
            <span className="text-xs text-muted-foreground select-none tabular-nums">
              {idx + 1}.
            </span>
            <span className="text-foreground truncate">{word}</span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={handleDownload}
        className="inline-flex items-center justify-center gap-2 w-full h-11 px-4 rounded-xl border border-border/70 bg-muted/40 hover:bg-muted/70 text-sm font-medium text-foreground transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {downloaded ? (
          <>
            <CheckCircleIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{t("downloaded")}</span>
          </>
        ) : (
          <span>{t("download")}</span>
        )}
      </button>

      <label className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/30 px-3.5 py-3 text-sm text-foreground cursor-pointer transition-colors hover:bg-muted/50">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
          className="h-4 w-4 rounded border-border accent-primary cursor-pointer"
        />
        <span>{t("confirm")}</span>
      </label>

      <button
        type="button"
        disabled={!confirmed}
        onClick={() => {
          window.location.href = redirectTo
        }}
        className={primaryBtnCls}
      >
        {t("continue")}
      </button>
    </div>
  )
}