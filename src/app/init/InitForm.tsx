"use client"

import { useTranslations } from "next-intl"
import { OnboardingCredentialsForm } from "@/components/OnboardingCredentialsForm"

type Props = {
  hint?: string
  tempPassword?: string
  isPreFilled?: boolean
  initialError?: string
}

function mapInitServerError(
  code: string | undefined,
  t: ReturnType<typeof useTranslations<"init">>
) {
  switch (code) {
    case "invalid_credentials":
      return t("errors.invalidCredentials")
    case "required":
      return t("errors.required")
    default:
      return t("errors.generic")
  }
}

export function InitForm({
  hint = "",
  tempPassword = "",
  isPreFilled = false,
  initialError = "",
}: Props) {
  const t = useTranslations("init")

  return (
    <OnboardingCredentialsForm
      hint={hint}
      initialSecret={tempPassword}
      secretFieldName="tempPassword"
      secretLabel={t("tempPassword")}
      secretAutoComplete="current-password"
      secretInputType="password"
      submitEndpoint="/api/init"
      payloadSecretKey="tempPassword"
      isPreFilled={isPreFilled}
      initialError={initialError}
      requireDifferentFromSecret
      mapServerError={mapInitServerError}
    />
  )
}