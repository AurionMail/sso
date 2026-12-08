import { first, type SearchParams } from "@/lib/server/search-params"
import { InitForm } from "./InitForm"

export const dynamic = "force-dynamic"

export default async function InitPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams
  const username = (first(sp.username) || first(sp.email) || "").trim().toLowerCase()
  const tempPassword = first(sp.tempPassword) ?? ""

  return (
    <InitForm
      hint={username}
      tempPassword={tempPassword}
      isPreFilled={Boolean(username && tempPassword)}
      initialError={first(sp.error) ?? ""}
    />
  )
}
