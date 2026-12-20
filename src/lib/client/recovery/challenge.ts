const LOGIN_CHALLENGE_KEY = "login_challenge"
const MAX_CHALLENGE_AGE_MS = 30 * 60 * 1000

export function readValidLoginChallenge(): string {
  const { challenge, date } = JSON.parse(localStorage.getItem(LOGIN_CHALLENGE_KEY) || "{}") as {
    challenge?: string
    date?: string
  }

  if (!challenge || !date || Date.now() - new Date(date).getTime() > MAX_CHALLENGE_AGE_MS) {
    throw new Error("Expired login challenge.")
  }

  localStorage.removeItem(LOGIN_CHALLENGE_KEY)

  return challenge
}