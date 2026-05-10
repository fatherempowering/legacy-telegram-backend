# Legacy Protocol Telegram Backend

Petit backend Vercel pour envoyer le rapport Legacy Protocol à Telegram sans exposer le bot token dans le HTML ou GitHub.

## Variables à configurer dans Vercel

- `TELEGRAM_BOT_TOKEN`: token du bot Telegram, jamais dans le code.
- `TELEGRAM_CHAT_ID`: identifiant du chat ou groupe qui reçoit les rapports.
- `ALLOWED_ORIGIN`: URL GitHub Pages du portail, par exemple `https://nom-utilisateur.github.io/nom-repo`.

## Après déploiement

Vercel donnera une URL comme:

```text
https://legacy-protocol-telegram-backend.vercel.app
```

Dans le HTML, remplacer:

```js
const REPORT_ENDPOINT = '/api/send-report';
```

par:

```js
const REPORT_ENDPOINT = 'https://legacy-protocol-telegram-backend.vercel.app/api/send-report';
```

## Payload reçu

Le frontend envoie:

```json
{
  "message": "rapport texte complet",
  "week": 1,
  "activeWeek": 2,
  "photos": [
    { "label": "FACE", "dataUrl": "data:image/jpeg;base64,..." }
  ]
}
```

Le backend envoie le texte avec `sendMessage`, puis chaque photo avec `sendPhoto`.
