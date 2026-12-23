import Link from "next/link"
import { Card, CardHeader } from "@/components/ui"
import { LockIcon } from "@/components/icons"
import { useTranslations } from "next-intl"

export default function RecoveryPage() {
  const t = useTranslations("recovery.main")
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center p-4 sm:p-6">
      <Card>
        <CardHeader
          title={t("title")}
          subtitle={t("subtitle")}
          titleId="recovery-title"
        />

        <div className="space-y-4 px-6 pb-6 sm:px-8 sm:pb-8">
          <div className="grid gap-3">
            <Link
              href="/recovery/words"
              className="group flex items-center justify-between gap-4 rounded-lg border border-border/60 bg-muted/40 p-4 text-left transition-colors hover:border-neutral-900 hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-900 dark:border-neutral-700 dark:bg-neutral-900/70 dark:hover:border-neutral-300 dark:hover:bg-neutral-900 dark:focus-visible:ring-neutral-300"
            >
              <div className="space-y-1">
                <div className="font-medium text-foreground">
                  {t("recoveryWithWordsTitle")}
                </div>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {t("recoveryWithWords")}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="shrink-0 text-sm text-neutral-500 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground dark:text-neutral-400"
              >
                →
              </span>
            </Link>

           <Link
              href="/recovery/contact"
              className="group flex items-center justify-between gap-4 rounded-lg border border-border/60 bg-muted/40 p-4 text-left transition-colors hover:border-neutral-900 hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-900 dark:border-neutral-700 dark:bg-neutral-900/70 dark:hover:border-neutral-300 dark:hover:bg-neutral-900 dark:focus-visible:ring-neutral-300"
            >
              <div className="space-y-1">
                <div className="font-medium text-foreground">
                  {t("recoveryWithContactTitle")}
                </div>
                <p className="text-sm text-neutral-500 dark:text-neutral-500">
                  {t("recoveryWithContact")}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="shrink-0 text-sm text-neutral-500 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground dark:text-neutral-400"
              >
                →
              </span>
            </Link>
          </div>
        </div>
      </Card>
    </main>
  )
}