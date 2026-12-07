import { NextResponse } from "next/server"

// /api/changePassword/* est appelé depuis le webmail (autre origine).
const baseHeaders = (): Record<string, string> => ({
  "Access-Control-Allow-Origin": process.env.WEBMAIL_DOMAIN_WP || "http://localhost:3000",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
})

export function corsPreflight(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: {
      ...baseHeaders(),
      "Access-Control-Allow-Headers":
        req.headers.get("access-control-request-headers") || "Content-Type",
    },
  })
}

export function corsJson(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: baseHeaders() })
}
