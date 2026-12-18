import { getTranslations } from "next-intl/server"
import { KeyIcon } from "@/components/icons"
import { Card, CardHeader, ErrorAlert } from "@/components/ui"
import { RegisterForm } from "./registerForm"

export default async function InitPage() {
  const t = await getTranslations("init")
  const apiUrl = process.env.CORE_API_URL ?? ""

  if (process.env.ALLOW_REGISTERING_WITH_VALIDATION_CHAIN !== "true") {
    return (
      <Card>
        <CardHeader
          icon={<KeyIcon className="w-8 h-8" />}
          title={t("title")}
          subtitle={t("subtitle")}
        />
        <div className="px-8 pb-8">
          <ErrorAlert message={t("errors.registrationDisabled")} />
        </div>
      </Card>
    )
  }

  return <RegisterForm apiUrl={apiUrl}  />
}