import type { ReactNode } from "react"
import { AlertIcon } from "./icons"
import { BrandLogoIcon } from "./brandIconLight"
import { BrandLogoIconDark } from "./brandIconDark"

// Classes reprises à l'identique des composants Svelte
export const cardCls =
  "rounded-2xl border border-border/60 bg-background/80 backdrop-blur-sm shadow-xl shadow-black/5 dark:shadow-black/20 overflow-hidden w-full max-w-md"

export const inputCls =
  "flex w-full border py-2 text-sm text-foreground placeholder:text-muted-foreground hover:border-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-50 h-11 px-3.5 bg-muted/40 border-border/60 rounded-xl focus:bg-background focus:border-primary/50 transition-all duration-200"

export const inputReadonlyCls =
  "flex w-full border py-2 text-sm text-foreground opacity-70 cursor-not-allowed select-none h-11 px-3.5 bg-muted/60 border-border/60 rounded-xl focus:outline-none"

export const primaryBtnCls =
  "inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 text-primary-foreground px-4 py-2 w-full h-11 font-medium text-[15px] bg-primary hover:bg-primary/90 transition-all duration-200 rounded-xl shadow-md shadow-primary/15 hover:shadow-lg hover:shadow-primary/20 cursor-pointer"

export const destructiveBtnCls =
  "inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 text-destructive-foreground px-4 py-2 w-full h-11 font-medium text-[15px] bg-destructive hover:bg-destructive/90 transition-all duration-200 rounded-xl shadow-md shadow-destructive/15 hover:shadow-lg hover:shadow-destructive/20 cursor-pointer"

export const ghostBtnCls =
  "inline-flex items-center justify-center w-full h-10 px-4 text-xs font-medium text-muted-foreground hover:text-foreground bg-transparent hover:bg-muted/50 rounded-xl transition-colors duration-200 cursor-pointer disabled:pointer-events-none disabled:opacity-50"

export const labelCls = "block text-sm font-medium text-foreground"

const tones = {
  primary: "bg-primary/10 text-primary border-primary/20",
  destructive: "bg-destructive/10 text-destructive border-destructive/20",
  success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
} as const

export function Card({ children }: { children: ReactNode }) {
  return <div className={cardCls}>{children}</div>
}

export function CardHeader({
  tone = "primary",
  title,
  subtitle,
  titleId,
  spin = false,
}: {
  tone?: keyof typeof tones
  title: string
  subtitle?: string
  titleId?: string
  spin?: boolean
}) {
  return (
    <div className="px-8 pt-10 pb-6 text-center">
      <div
        className={'inline-flex items-center justify-center mb-5  rounded-2xl ' + (spin ? "animate-spin" : "")}
      >
        <BrandLogoIcon className="w-20 h-20 dark:hidden" />
        <BrandLogoIconDark className="w-20 h-20 hidden dark:block" />
      </div>
      <h1 id={titleId} className="text-2xl font-semibold text-foreground tracking-tight">
        {title}
      </h1>
      {subtitle ? <p className="text-sm text-muted-foreground mt-1.5">{subtitle}</p> : null}
    </div>
  )
}

export function ErrorAlert({ message }: { message: string }) {
  if (!message) return null
  return (
    <div
      className="mb-5 p-3 rounded-xl border border-destructive/20 bg-destructive/5 flex items-start gap-3"
      role="alert"
      aria-live="polite"
    >
      <div className="w-10 h-10 rounded-full bg-destructive/15 text-destructive flex items-center justify-center shrink-0 shadow-sm">
        <AlertIcon className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0 self-center flex items-center gap-2">
        <p className="text-sm text-destructive flex-1 leading-relaxed">{message}</p>
      </div>
    </div>
  )
}

export function NoticeBox({ children }: { children: ReactNode }) {
  return (
    <div className="p-4 rounded-xl border border-border/60 bg-muted/30 text-center">
      <p className="text-xs text-muted-foreground leading-relaxed">{children}</p>
    </div>
  )
}
