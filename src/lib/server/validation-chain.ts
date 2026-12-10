interface ValidationChain {
  id: string;
  validation_chain: string;
  comment: string;
  usage_count: number;
  enabled: boolean;
  max_usage: number | null;
  created_at: string;
  updated_at: string;
}

interface VerifyValidationChainResponse {
  valid: boolean;
  chain?: ValidationChain;
  error?: string;
}

function getApiBaseUrl(): string {
  const baseUrl = process.env.CORE_API_URL;
  if (!baseUrl) {
    throw new Error("Missing CORE_API_URL environment variable");
  }
  return baseUrl.replace(/\/+$/, "");
}

function getInternalSecret(): string {
  const secret = process.env.CORE_API_INTERNAL_SECRET;
  if (!secret) {
    throw new Error("Missing CORE_API_INTERNAL_SECRET environment variable");
  }
  return secret;
}

/**
 * Verifies a validation chain against the internal API and increments its usage count
 * when valid. Returns "yes" if valid, or "no" if invalid, disabled, expired by usage,
 * or not found.
 */
export async function checkValidationChainValidity(
  validationChain: string
): Promise<boolean> {
  const trimmed = validationChain.trim();
  if (!trimmed) {
    return false;
  }

  const url = `${getApiBaseUrl()}/api/internal/validation-chains/verify`;
  const secret = getInternalSecret();

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${secret}`,
    },
    body: JSON.stringify({ validation_chain: trimmed }),
    cache: "no-store",
  });

  if (response.status === 400 || response.status === 404 || response.status === 409) {
    return false;
  }

  if (!response.ok) {
    throw new Error(
      `Validation chain verify failed with status ${response.status}`
    );
  }

  const data = (await response.json()) as VerifyValidationChainResponse;
  return data.valid;
}