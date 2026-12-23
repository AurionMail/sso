import { base64ToBuffer } from "@/lib/client/crypto"
import type { KeyRecord, PGPKeyPayload, WebAuthnData } from "./types"

function mapWebAuthn(webauthn?: WebAuthnData<string>): WebAuthnData<ArrayBuffer> | undefined {
  if (!webauthn) return undefined
  return {
    credentialId: base64ToBuffer(webauthn.credentialId),
    encryptedPassphrase: base64ToBuffer(webauthn.encryptedPassphrase),
    iv: base64ToBuffer(webauthn.iv),
  }
}

export function pgpKeyPayloadToRecord(key: PGPKeyPayload): KeyRecord {
  return {
    ...key,
    encryptedPrivateKey: base64ToBuffer(key.encryptedPrivateKey),
    salt: base64ToBuffer(key.salt),
    iv: base64ToBuffer(key.iv),
    aesSalt: key.aesSalt ? base64ToBuffer(key.aesSalt) : undefined,
    webauthn: mapWebAuthn(key.webauthn),
  }
}