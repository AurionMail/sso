import { getRequestConfig } from "next-intl/server"
import { cookies, headers } from "next/headers"

type Messages = { [key: string]: string | Messages }

const SUPPORTED = ["fr", "en"] as const

function merge(base: Messages, over: Messages): Messages {
  const out: Messages = { ...base }
  for (const [k, v] of Object.entries(over)) {
    const b = out[k]
    out[k] = typeof v === "object" && typeof b === "object" ? merge(b, v) : v
  }
  return out
}

// Même logique que l'ancien client : cookie `i18next`, sinon langue du navigateur.
async function resolveLocale(): Promise<(typeof SUPPORTED)[number]> {
  const fromCookie = (await cookies()).get("i18next")?.value
  if (fromCookie && (SUPPORTED as readonly string[]).includes(fromCookie)) {
    return fromCookie as (typeof SUPPORTED)[number]
  }
  const accept = (await headers()).get("accept-language") ?? ""
  return accept.toLowerCase().startsWith("fr") ? "fr" : "en"
}

export default getRequestConfig(async () => {
  const locale = await resolveLocale()
  const en = (await import("../../messages/en.json")).default as Messages
  const current = (await import(`../../messages/${locale}.json`)).default as Messages
  // Les clés manquantes retombent sur l'anglais (comme fallbackLng: 'en')
  return { locale, messages: locale === "en" ? en : merge(en, current) }
})
