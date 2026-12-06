# Worker do portfólio

1. Cloudflare > Workers & Pages > portfolio-notifier.
2. Settings > Variables and Secrets: secrets `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID`.
3. Storage & Databases > KV: crie um namespace e ligue ao Worker com o nome `KV`.
4. Cole `portfolio-notifier.js` no editor e faça o deploy.
5. Settings > Triggers > Cron Triggers: `55 2 * * *`.

Publique o Worker junto com o site novo, porque as rotas mudaram.
Link marcado para divulgação: `https://marcus7170.github.io/portfolio/?ref=linkedin`.
Coloque o currículo em `assets/curriculo-marcus-soares.pdf` antes de publicar.
Nunca coloque tokens no código nem no repositório.
