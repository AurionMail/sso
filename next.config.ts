import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts")

const nextConfig: NextConfig = {
  output: "standalone",
  agentRules: false,
  poweredByHeader: false,
  experimental : {agentUpgrade: false},
  // WASM / modules natifs : chargés par Node, pas bundlés
  serverExternalPackages: ["@serenity-kit/opaque", "ldapts"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          // La page SSO n'est jamais embarquée en iframe (ce sont les *bridges*
          // du webmail / cryptpad qui sont embarqués par le SSO, pas l'inverse).
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
    ]
  },
}

export default withNextIntl(nextConfig)
