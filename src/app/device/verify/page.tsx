import { notFound } from "next/navigation"
import { first, type SearchParams } from "@/lib/server/search-params"
import { DeviceForm } from "./DeviceForm"

export const dynamic = "force-dynamic"

export default async function DeviceVerifyPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams
  const challenge = first(sp.device_challenge)
  if (!challenge) notFound()
  return <DeviceForm challenge={challenge} userCode={first(sp.user_code) ?? ""} />
}
