(() => {
  const CODE = {"pool": ["app/database/safe_pool.py (BSL.LAT)", "import mysql.connector\nfrom mysql.connector.pooling import MySQLConnectionPool\nfrom flask import g, has_app_context\n\n# Inicializa o Pool de Conexões do MySQL para reuso de conexões TCP (BSL.LAT)\ndb_pool = MySQLConnectionPool(\n    pool_name=\"bsl_pool\",\n    pool_size=16,\n    host=Config.DB_HOST,\n    user=Config.DB_USER,\n    password=Config.DB_PASSWORD,\n    database=Config.DB_NAME\n)\n\nclass SafePooledConnection:\n    \"\"\"Wrapper protetor para conexões emprestadas do pool\"\"\"\n    def __init__(self, cnx):\n        self._cnx = cnx\n        self._closed = False\n\n    def __getattr__(self, name):\n        return getattr(self._cnx, name)\n\n    def close(self):\n        if not self._closed and self._cnx:\n            self._closed = True\n            try:\n                self._cnx.close() # Devolve a conexão ao pool\n            except Exception:\n                pass\n\ndef get_db_connection():\n    if has_app_context():\n        if 'db_conn' in g and g.db_conn:\n            if hasattr(g.db_conn, 'is_connected') and g.db_conn.is_connected():\n                return g.db_conn\n        raw_conn = db_pool.get_connection()\n        conn = SafePooledConnection(raw_conn)\n        g.db_conn = conn\n        return conn\n    return SafePooledConnection(db_pool.get_connection())"], "schema": ["app/database/schema_versioning.py (BSL.LAT)", "def ensure_md3_schema(conn):\n    \"\"\"Garante tabelas do sistema sem travar metadados no boot (BSL.LAT)\"\"\"\n    cursor = conn.cursor(dictionary=True)\n    cursor.execute(\"\"\"\n        CREATE TABLE IF NOT EXISTS _schema_migrations (\n            version_key VARCHAR(64) PRIMARY KEY,\n            applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP\n        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4\n    \"\"\")\n    conn.commit()\n\n    CURRENT_VERSION = \"v2026_10_09_perf_v1\"\n    cursor.execute(\"SELECT 1 FROM _schema_migrations WHERE version_key = %s\", (CURRENT_VERSION,))\n    if cursor.fetchone():\n        # Migrações já aplicadas: Pula 227 checagens e inicializa em 0.02s!\n        return\n\n    # Executa DDL somente na primeira vez da migração\n    apply_all_migrations(cursor)\n    cursor.execute(\"INSERT INTO _schema_migrations (version_key) VALUES (%s)\", (CURRENT_VERSION,))\n    conn.commit()"], "fefo": ["APS-4 • model/Lote.java (PharmaStock)", "// trecho de model/Lote.java\n    public int compareTo(Lote outro) {\n        int compData = this.dataValidade.compareTo(outro.dataValidade);\n        if (compData != 0) {\n            return compData;\n        }\n        return Integer.compare(this.idLote, outro.idLote);\n    }"], "worker": ["worker/portfolio-notifier.js", "// trecho do Cloudflare Worker deste site\nasync function telegram(env, text) {\n  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {\n    method: 'POST', headers: { 'Content-Type': 'application/json' },\n    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true })\n  });\n  return r.ok;\n}\n\nasync function limited(env, ip, path) {\n  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(env.TELEGRAM_BOT_TOKEN + ip));\n  const id = [...new Uint8Array(hash)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');\n  const key = `rl:${path}:${id}:${Math.floor(Date.now() / 3600000)}`;\n  const n = Number(await env.KV.get(key)) || 0;\n  if (n >= LIMITS[path]) return true;\n  await env.KV.put(key, String(n + 1), { expirationTtl: 3700 });\n  return false;\n}"]};
  const API = 'https://portfolio-notifier.marcussoares527.workers.dev';
  // Fora do domínio publicado (prévia, arquivo local) nada é enviado.
  const live = location.hostname === 'marcus7170.github.io';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  let lang = 'pt';
  const say = (pt, en) => (lang === 'pt' ? pt : en);

  $$('[data-en]').forEach(el => { el.dataset.pt = el.innerHTML; });
  $('#lang').onclick = () => {
    lang = say('en', 'pt');
    root.lang = say('pt-BR', 'en');
    $$('[data-en]').forEach(el => { el.innerHTML = el.dataset[lang]; });
    $('#lang').textContent = say('EN', 'PT');
    $('#status').textContent = $('#cvnote').textContent = '';
  };

  addEventListener('scroll', () => $('#main-nav').classList.toggle('scrolled', scrollY > 40), { passive: true });

  $$('.filter-btn').forEach(b => b.onclick = () => {
    $$('.filter-btn').forEach(x => x.classList.toggle('active', x === b));
    $$('.project-card').forEach(c => { c.hidden = b.dataset.filter !== 'all' && c.dataset.category !== b.dataset.filter; });
  });

  const load = key => { [$('#terminal-filename').textContent, $('#code').textContent] = CODE[key]; };
  $$('.terminal-tab').forEach(b => b.onclick = () => {
    $$('.terminal-tab').forEach(x => x.classList.toggle('active', x === b));
    load(b.dataset.snippet);
  });
  load('pool');
  $('#copy').onclick = () => navigator.clipboard?.writeText($('#code').textContent).catch(() => {});

  const notice = $('#notice');
  const hide = () => { notice.hidden = true; };
  setTimeout(() => { notice.hidden = false; setTimeout(hide, 12000); }, 3500);
  notice.querySelector('button').onclick = hide;

  if (!calm && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(list => list.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); io.unobserve(e.target);
      setTimeout(() => e.target.classList.remove('reveal', 'in'), 700);
    }), { threshold: .08 });
    $$('.metric-card, .project-card, .terminal-container, .timeline-node').forEach(el => { el.classList.add('reveal'); io.observe(el); });
    $$('.tilt-card').forEach(c => {
      c.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = c.getBoundingClientRect();
        c.style.transform = `perspective(900px) rotateX(${((e.clientY - r.top) / r.height - .5) * -4}deg) rotateY(${((e.clientX - r.left) / r.width - .5) * 4}deg)`;
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
  }

  // Back-end
  const send = (path, data) => fetch(API + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), keepalive: true
  });
  const context = () => ({
    ref: (new URLSearchParams(location.search).get('ref') || '').slice(0, 40),
    referrer: document.referrer.slice(0, 200),
    device: (matchMedia('(max-width: 760px)').matches ? 'Mobile' : 'Desktop') + ` (${innerWidth}x${innerHeight})`,
    lang: navigator.language || ''
  });
  if (live) {
    let seen = false;
    try { seen = sessionStorage.getItem('seen'); sessionStorage.setItem('seen', '1'); } catch {}
    if (!seen && !navigator.webdriver) send('/visit', context()).catch(() => {});
  }
  $$('#cv, .cv').forEach(a => a.addEventListener('click', e => {
    if (live) { send('/cv', context()).catch(() => {}); return; }
    e.preventDefault();
    $('#cvnote').textContent = say('Prévia: o PDF entra na versão final.', 'Preview: the PDF comes with the final version.');
  }));

  $('#form').onsubmit = async e => {
    e.preventDefault();
    const form = e.target, status = $('#status'), button = form.querySelector('button');
    if (!live) { status.textContent = say('Prévia: o recado não foi enviado.', 'Preview: the message was not sent.'); return; }
    button.disabled = true;
    try {
      const r = await send('/message', { ...Object.fromEntries(new FormData(form)), ...context() });
      if (!r.ok) throw new Error(r.status);
      form.reset();
      status.textContent = say('Recado enviado. Obrigado!', 'Message sent. Thank you!');
    } catch {
      status.textContent = say('Não consegui enviar. Me chame pelo LinkedIn.', 'Could not send. Please reach me on LinkedIn.');
    }
    button.disabled = false;
  };
})();
