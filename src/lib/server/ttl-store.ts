// Petits stores en mémoire avec expiration.
// Attachés à globalThis pour survivre au hot-reload en dev.

class TtlStore<T> {
  private map = new Map<string, { value: T; expiresAt: number }>()
  constructor(private ttlMs: number) {}

  put(value: T): string {
    this.purge()
    const id = crypto.randomUUID()
    this.map.set(id, { value, expiresAt: Date.now() + this.ttlMs })
    return id
  }

  /** Lecture à usage unique : l'entrée est supprimée dans tous les cas. */
  take(id: string): T | null {
    const entry = this.map.get(id)
    this.map.delete(id)
    return entry && entry.expiresAt > Date.now() ? entry.value : null
  }

  private purge() {
    const now = Date.now()
    for (const [k, v] of this.map) if (v.expiresAt <= now) this.map.delete(k)
  }
}

type Stores = {
  opaque: TtlStore<{ serverLoginState: string; username: string, accountState: string }>
  oidc: TtlStore<{ challenge: string; code_verifier: string }>
  ssoHandoff: TtlStore<{ redirect_to: string; core_api_token: string }>
}

const g = globalThis as unknown as { __aurionStores?: Stores }

export const stores: Stores = (g.__aurionStores ??= {
  opaque: new TtlStore(2 * 60 * 1000),
  oidc: new TtlStore(10 * 60 * 1000),
  ssoHandoff: new TtlStore(2 * 60 * 1000),
})
