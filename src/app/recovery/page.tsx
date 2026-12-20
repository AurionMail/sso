import Link from "next/link"

export default function RecoveryPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-6 p-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Récupération du compte</h1>
        <p className="text-sm text-neutral-500">
          Choisissez une méthode pour reconstruire votre clé maître HKDF.
        </p>
      </div>

      <div className="grid gap-4">
        <Link
          href="/recovery/words"
          className="rounded-lg border border-neutral-800 bg-neutral-900 p-4 text-left transition hover:border-neutral-600"
        >
          <div className="font-medium text-white">Récupération avec mots</div>
          <div className="text-sm text-neutral-400">
            Saisissez vos 15 mots de récupération pour déverrouiller la clé.
          </div>
        </Link>

        <button
          type="button"
          disabled
          aria-disabled="true"
          className="cursor-not-allowed rounded-lg border border-neutral-800 bg-neutral-900/50 p-4 text-left opacity-50"
        >
          <div className="font-medium text-neutral-400">
            Récupération par contact de confiance
          </div>
          <div className="text-sm text-neutral-500">Bientôt disponible</div>
        </button>
      </div>
    </main>
  )
}