// Cloudflare Worker do portfólio.
// Secrets obrigatórios: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID. Binding KV obrigatório: KV.
// Nenhum valor secreto fica neste arquivo.
const ORIGIN = 'https://marcus7170.github.io';
const LIMITS = { '/message': 3, '/visit': 4, '/cv': 5 }; // por IP, por hora (aproximado)

const headers = {
  'Access-Control-Allow-Origin': ORIGIN,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
};
const reply = (status, ok) => new Response(JSON.stringify({ ok }), { status, headers });
const clean = (v, max) => String(v ?? '').trim().slice(0, max);
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

async function telegram(env, text) {
  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true })
  });
  return r.ok;
}

async function limited(env, ip, path) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(env.TELEGRAM_BOT_TOKEN + ip));
  const id = [...new Uint8Array(hash)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
  const key = `rl:${path}:${id}:${Math.floor(Date.now() / 3600000)}`;
  const n = Number(await env.KV.get(key)) || 0;
  if (n >= LIMITS[path]) return true;
  await env.KV.put(key, String(n + 1), { expirationTtl: 3700 });
  return false;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const path = new URL(request.url).pathname;
    if (request.method !== 'POST' || !Object.hasOwn(LIMITS, path)) return reply(404, false);
    if (request.headers.get('Origin') !== ORIGIN) return reply(403, false);
    if (/bot|crawler|spider|headless|lighthouse/i.test(request.headers.get('User-Agent') || '')) return reply(200, true);

    let body;
    try {
      const raw = await request.text();
      if (raw.length > 4000) return reply(413, false);
      body = JSON.parse(raw) || {};
    } catch { return reply(400, false); }

    if (await limited(env, request.headers.get('CF-Connecting-IP') || '?', path)) return reply(429, false);

    const cf = request.cf || {};
    const place = [[cf.city, cf.region].filter(Boolean).join(', ') || 'local não identificado', cf.country].filter(Boolean).join(' - ');
    const isp = cf.asOrganization ? ` (${clean(cf.asOrganization, 60)})` : '';
    let from = clean(body.ref, 40);
    if (!from) { try { from = new URL(body.referrer).hostname; } catch { from = 'Acesso Direto'; } }
    const when = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }).replace(',', '');
    const info = `📍 Local: ${place}${isp}\n🔗 Origem: ${from}\n💻 Dispositivo: ${clean(body.device, 40)}\n🌐 Idioma: ${clean(body.lang, 12) || '?'}\n⏰ Horário: ${when}`;

    if (path === '/message') {
      if (body.website) return reply(200, true); // campo-isca preenchido: robô
      const name = clean(body.name, 80), contact = clean(body.reply, 120), message = clean(body.message, 1500);
      if (!name || !contact || !message) return reply(400, false);
      const ok = await telegram(env, `✉️ NOVO RECADO NO PORTFÓLIO!\n\nDe: ${name}\nResponder em: ${contact}\n\n${message}\n\n${info}`);
      return reply(ok ? 200 : 502, ok);
    }
    if (path === '/cv') {
      await telegram(env, `📄 CURRÍCULO BAIXADO!\n\n${info}`);
      return reply(200, true);
    }
    // Visita: alerta imediato (até 4 por hora por visitante) e contagem para o resumo diário.
    // Um registro por visita, para não perder contagem em acessos simultâneos.
    await env.KV.put(`v:${today()}:${crypto.randomUUID()}`, '', { expirationTtl: 172800, metadata: { from } });
    await telegram(env, `🚨 NOVO ACESSO NO PORTFÓLIO!\n\n${info}`);
    return reply(200, true);
  },

  // Cron Trigger: "55 2 * * *" (23h55 em Brasília).
  async scheduled(event, env) {
    const count = {};
    let total = 0, cursor;
    do {
      const page = await env.KV.list({ prefix: `v:${today()}:`, cursor });
      for (const k of page.keys) {
        const from = k.metadata?.from || 'Acesso Direto';
        count[from] = (count[from] || 0) + 1;
        total++;
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    if (!total) return;
    const lines = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `• ${k}: ${n}`);
    await telegram(env, `📊 Portfólio hoje: ${total} visita(s)\n${lines.join('\n')}`);
  }
};
