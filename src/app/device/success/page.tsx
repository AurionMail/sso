import { getTranslations } from "next-intl/server"
import { CheckCircleIcon } from "@/components/icons"
import { Card, CardHeader } from "@/components/ui"

export default async function DeviceSuccessPage() {
  const t = await getTranslations("device")
  return (
    <Card>
      <CardHeader
        icon={<CheckCircleIcon className="w-8 h-8" />}
        tone="success"
        title={t("successTitle")}
        subtitle={t("successSubtitle")}
      />
      <div className="pb-8" />
    </Card>
  )
}
