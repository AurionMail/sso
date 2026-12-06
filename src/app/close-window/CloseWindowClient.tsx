"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { XIcon } from "@/components/icons"
import { cardCls, ghostBtnCls } from "@/components/ui"

export function CloseWindowClient() {
  const t = useTranslations("closeWindow")
  const [failedToClose, setFailedToClose] = useState(false)
  const ran = useRef(false)

  function attemptClose() {
    window.close()
    setTimeout(() => setFailedToClose(true), 300)
  }

  useEffect(() => {
    if (ran.current) return
    ran.current = true
    attemptClose()
  }, [])

  return (
    <div className={`${cardCls} p-8 text-center space-y-4`}>
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-muted text-muted-foreground border border-border/60 shadow-sm mx-auto">
        <XIcon className="w-6 h-6" />
      </div>

      <h1 className="text-2xl font-semibold text-foreground tracking-tight">{t("title")}</h1>
      <p className="text-sm text-muted-foreground leading-relaxed">{t("subtitle")}</p>

      {failedToClose && (
        <div className="pt-2">
          <button type="button" onClick={attemptClose} className={ghostBtnCls}>
            {t("button")}
          </button>
        </div>
      )}
    </div>
  )
}
