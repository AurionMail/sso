import { getTranslations } from "next-intl/server"
import { CheckCircleIcon, LoginIcon } from "@/components/icons"
import { Card, CardHeader, NoticeBox, primaryBtnCls } from "@/components/ui"

export const dynamic = "force-dynamic"

export default async function ExitedPage() {
  const t = await getTranslations("loggedOut")
  const webmailDomain = process.env.WEBMAIL_DOMAIN_WP || "/"
  const externalSSOURL = process.env.EXTERNAL_OIDC_LOGOUT_URI || ""

  return (
    <Card>
      <CardHeader
        icon={<CheckCircleIcon className="w-8 h-8" />}
        tone="success"
        title={t("title")}
        subtitle={t("subtitle")}
        titleId="logged-out-title"
      />

      <div className="px-8 pb-8 space-y-6">
        <NoticeBox>{t("securityNotice")}</NoticeBox>

        <div className="space-y-3 pt-1">
          <a href={webmailDomain} className={primaryBtnCls}>
            <div className="flex items-center gap-2">
              <LoginIcon className="w-4 h-4" />
              <span>{t("reconnect")}</span>
            </div>
          </a>
          {externalSSOURL !== "" && (
            <a href={externalSSOURL} className={primaryBtnCls}>
              <div className="flex items-center gap-2">
                <LoginIcon className="w-4 h-4" />
                <span>{t("fromExt")}</span>
              </div>
            </a>
          )}
        </div>
      </div>
    </Card>
  )
}
