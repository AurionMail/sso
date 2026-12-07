// Génère un OPAQUE_SERVER_SETUP. À faire UNE fois, puis à garder secret.
// Attention : changer cette valeur invalide tous les mots de passe déjà enregistrés.
import * as opaque from "@serenity-kit/opaque"

await opaque.ready
console.log(opaque.server.createSetup())
