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

/** URL absolue publique (derrière un proxy, req.url contient l'hôte interne). */
export const publicUrl = (path: string) => new URL(path, process.env.BASE_URL)
