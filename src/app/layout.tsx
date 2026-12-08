import type { Metadata } from "next"
import { NextIntlClientProvider } from "next-intl"
import { getLocale } from "next-intl/server"
import "./globals.css"

export const metadata: Metadata = {
  title: "Aurion SSO",
  icons: { icon: "/icon.png" },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  return (
    <html lang={locale} className="h-full bg-background">
      <body className="h-full flex items-center justify-center p-4 antialiased text-foreground">
        <NextIntlClientProvider>
          <div className="w-full flex items-center justify-center">{children}</div>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
