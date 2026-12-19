"use client"

import { useState } from "react"
import { downloadRecoveryPdf } from "@/lib/client/recovery"
import { primaryBtnCls } from "@/components/ui"

type Props = {
  username: string
  words: string[]
  redirectTo: string
}

export function RecoveryWordsStep({ username, words, redirectTo }: Props) {
  const [confirmed, setConfirmed] = useState(false)

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        Save these recovery words in a safe place. They can be used to recover your account and data if you lose your password. You will only see them once.
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 rounded-lg border p-4 bg-gray-50 font-mono text-sm">
        {words.map((word, idx) => (
          <div key={`${word}-${idx}`} className="flex items-center gap-2">
            <span className="text-gray-400">{idx + 1}.</span>
            <span>{word}</span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => downloadRecoveryPdf(username, words)}
        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-100"
      >
        Download PDF (will write to your disk !!)
      </button>

      <label className="flex items-center gap-2.5 text-sm cursor-pointer">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
          className="h-4 w-4"
        />
        <span>C&apos;est bon j&apos;ai les mots</span>
      </label>

      <button
        type="button"
        disabled={!confirmed}
        onClick={() => {
          window.location.href = redirectTo
        }}
        className={primaryBtnCls}
      >
        Finish setup
      </button>
    </div>
  )
}