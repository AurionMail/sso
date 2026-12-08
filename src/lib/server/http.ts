import { NextResponse } from "next/server"

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status })

/** Lit un corps JSON. Refuse tout autre content-type (mitigation CSRF : un POST JSON cross-site déclenche un preflight CORS). */
export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  if (!req.headers.get("content-type")?.includes("application/json")) return null
  try {
    const body = await req.json()
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null
  } catch {
    return null
  }
}

export const str = (v: unknown): string => (typeof v === "string" ? v : "")

export function publicUrl(path: string): URL {
  const base = process.env.BASE_URL
  if (!base) throw new Error("BASE_URL is not set")
  return new URL(base.replace(/\/+$/, "") + path)
}