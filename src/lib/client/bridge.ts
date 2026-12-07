// Déconnexion des apps Aurion (webmail, cryptpad) via leurs pages "bridge" en iframe cachée.

export type Bridge = { name: string; origin: string; path?: string }

export function logoutFromBridges(bridges: Bridge[], timeoutMs = 3500): Promise<void> {
  const targets = bridges.filter((b) => Boolean(b.origin))
  if (targets.length === 0) return Promise.resolve()

  return new Promise((resolve) => {
    const origins = new Set(targets.map((b) => b.origin))
    const done = new Set<string>()
    const iframes: HTMLIFrameElement[] = []
    let finished = false

    const finish = () => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      window.removeEventListener("message", onMessage)
      iframes.forEach((f) => f.remove())
      resolve()
    }
    const markDone = (origin: string) => {
      done.add(origin)
      if (done.size >= origins.size) finish()
    }

    const timer = setTimeout(() => {
      console.warn("Bridge logout timeout: continuing anyway.")
      finish()
    }, timeoutMs)

    const onMessage = (event: MessageEvent) => {
      if (!origins.has(event.origin)) return
      if (event.data && event.data.type === "LOGOUT_SUCCESS") markDone(event.origin)
    }
    window.addEventListener("message", onMessage)

    for (const bridge of targets) {
      const iframe = document.createElement("iframe")
      iframe.src = bridge.origin + (bridge.path ?? "/bridge-minimal.html")
      iframe.style.display = "none"
      iframe.onload = () => iframe.contentWindow?.postMessage({ type: "LOGOUT" }, bridge.origin)
      iframe.onerror = () => {
        console.error(`Can't load iframe: ${bridge.name}`)
        markDone(bridge.origin)
      }
      iframes.push(iframe)
      document.body.appendChild(iframe)
    }
  })
}
