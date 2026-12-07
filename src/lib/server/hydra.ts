import { Configuration, OAuth2Api } from "@ory/hydra-client-fetch"

const configuration = new Configuration({
  basePath: process.env.HYDRA_ADMIN_URL,
  accessToken: process.env.ORY_API_KEY || process.env.ORY_PAT,
  headers: process.env.MOCK_TLS_TERMINATION ? { "X-Forwarded-Proto": "https" } : undefined,
})

export const hydraAdmin = new OAuth2Api(configuration)
