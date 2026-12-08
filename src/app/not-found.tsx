import { getTranslations } from "next-intl/server"
import { ErrorAlert } from "@/components/ui"

export default async function NotFound() {
  const t = await getTranslations("errors")
  return (
    <div className="w-full max-w-md">
      <ErrorAlert message={t("notFound")} />
    </div>
  )
}
