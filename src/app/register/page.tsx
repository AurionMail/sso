import { first, type SearchParams } from "@/lib/server/search-params"
import { RegisterForm } from "./registerForm"

export const dynamic = "force-dynamic"

export default async function InitPage({ searchParams }: { searchParams: SearchParams }) {

  return (
    <RegisterForm
    />
  )
}
