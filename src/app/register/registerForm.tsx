"use client"

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { OnboardingCredentialsForm } from "@/components/OnboardingCredentialsForm"
import { Spinner } from "@/components/icons"
import { inputCls } from "@/components/ui"

type Props = {
  apiUrl: string
  hint?: string
  validationChain?: string
  isPreFilled?: boolean
  initialError?: string
}

type UsernameStatus = "idle" | "checking" | "available" | "taken" | "error"

function mapRegisterServerError(
  code: string | undefined,
  t: ReturnType<typeof useTranslations<"init">>
) {
  switch (code) {
    case "invalid_credentials":
      return t("errors.invalidToken")
    case "required":
      return t("errors.required")
    case "username_taken":
      return t("errors.usernameTaken")
    default:
      return t("errors.generic")
  }
}

export function RegisterForm({
  apiUrl,
  hint = "",
  validationChain = "",
  isPreFilled = false,
  initialError = "",
}: Props) {
  const t = useTranslations("init")

  const [username, setUsername] = useState(hint)
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>("idle")

  useEffect(() => {
    if (isPreFilled) {
      setUsernameStatus("idle")
      return
    }

    const cleanUsername = username.trim().toLowerCase()
    if (!cleanUsername || cleanUsername.length < 3) {
      setUsernameStatus("idle")
      return
    }

    const controller = new AbortController()
    setUsernameStatus("checking")

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${apiUrl}/api/auth/check`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: cleanUsername }),
          signal: controller.signal,
        })

        if (!res.ok) {
          setUsernameStatus("error")
          return
        }

        const data: { exists?: boolean } = await res.json()
        setUsernameStatus(data.exists ? "taken" : "available")
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setUsernameStatus("error")
        }
      }
    }, 300)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [username, isPreFilled, apiUrl])

  const isSubmitDisabled = usernameStatus === "taken" || usernameStatus === "checking"

  const usernameSlot = (
    <div className="relative">
      <input
        type="text"
        id="username"
        name="username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
        autoComplete="username"
        className={`${inputCls} pr-10`}
      />

      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
        {usernameStatus === "checking" && <Spinner className="w-4 h-4 text-gray-400" />}

        {usernameStatus === "available" && (
          <svg
            className="h-5 w-5 text-green-600"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-label="Available"
          >
            <path
              fillRule="evenodd"
              d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
              clipRule="evenodd"
            />
          </svg>
        )}

        {usernameStatus === "taken" && (
          <svg
            className="h-5 w-5 text-red-600"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-label="Already taken"
          >
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        )}
      </div>
    </div>
  )

  const extraUsernameMessage =
    !isPreFilled && usernameStatus === "taken" ? (
      <p className="text-xs text-red-600">{mapRegisterServerError("username_taken", t)}</p>
    ) : null

  return (
    <OnboardingCredentialsForm
      hint={hint}
      initialSecret={validationChain}
      secretFieldName="validationChain"
      secretLabel={t("validationChain")}
      secretInputType="text"
      submitEndpoint="/api/register"
      payloadSecretKey="validationChain"
      isPreFilled={isPreFilled}
      initialError={initialError}
      blockSubmit={isSubmitDisabled}
      usernameSlot={usernameSlot}
      username={username}
      extraUsernameMessage={extraUsernameMessage}
      mapServerError={mapRegisterServerError}
      onUsernameChange={setUsername}
      onServerErrorCode={(code) => {
        if (code === "username_taken") setUsernameStatus("taken")
      }}
    />
  )
}