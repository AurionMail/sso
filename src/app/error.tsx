"use client"

import { useTranslations } from "next-intl"
import { ErrorAlert } from "@/components/ui"

export default function ErrorPage() {
  const t = useTranslations("errors")
  return (
    <div className="w-full max-w-md">
      <ErrorAlert message={t("generic")} />
    </div>
  )
}
