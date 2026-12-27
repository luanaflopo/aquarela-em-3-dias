// Servidor do Aquarela em 3 dias: entrada com o Google e backup no Drive de quem entrou.
// Nada fica guardado aqui. A sessão vai cifrada em um cookie e o progresso, no Drive da pessoa.
const ARQ = 'Aquarela em 3 dias - meu progresso.json';
const DRIVE = 'https://www.googleapis.com/auth/drive.file';
const te = new TextEncoder(), td = new TextDecoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const de64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const chave = async env => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', te.encode('aquarela:' + env.GOOGLE_CLIENT_SECRET)), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function fechar(env, o) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await chave(env), te.encode(JSON.stringify(o))));
}
async function abrir(env, t) {
  try { const [a, b] = t.split('.'); return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: de64(a) }, await chave(env), de64(b)))); }
  catch { return null; }
}
const lerCookie = (r, n) => (r.headers.get('Cookie') || '').split(/; */).find(c => c.startsWith(n + '='))?.slice(n.length + 1);
const cookie = (n, v, s) => `${n}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${s}`;
const json = (o, status = 200, c) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(c ? { 'Set-Cookie': c } : {}) } });
const ir = (para, cs = []) => { const h = new Headers({ Location: para, 'Cache-Control': 'no-store' }); cs.forEach(c => h.append('Set-Cookie', c)); return new Response(null, { status: 302, headers: h }); };
const pedirToken = p => fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams(p) });

const vivos = new Map();
async function acesso(env, rt) {
  const v = vivos.get(rt);
  if (v && v.ate > Date.now()) return v.t;
  const r = await pedirToken({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: rt, grant_type: 'refresh_token' });
  if (r.status === 400 || r.status === 401) throw { sessao: true };
  if (!r.ok) throw new Error('token ' + r.status);
  const j = await r.json();
  if (vivos.size > 200) vivos.clear();
  vivos.set(rt, { t: j.access_token, ate: Date.now() + (j.expires_in - 120) * 1000 });
  return j.access_token;
}
async function google(t, url, o = {}) {
  const r = await fetch('https://www.googleapis.com' + url, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + t } });
  if (r.status === 401) throw { sessao: true };
  if (!r.ok) throw new Error('drive ' + r.status);
  return r;
}
async function lerDrive(t) {
  const q = new URLSearchParams({ q: `name='${ARQ}' and trashed=false`, orderBy: 'createdTime', pageSize: '1', fields: 'files(id)' });
  const id = (await (await google(t, '/drive/v3/files?' + q)).json()).files?.[0]?.id;
  if (!id) return {};
  const txt = await (await google(t, `/drive/v3/files/${id}?alt=media`)).text();
  try { return { id, dados: JSON.parse(txt) }; } catch { return { id }; }
}
async function gravarDrive(t, id, dados) {
  const corpo = JSON.stringify(dados), h = { 'Content-Type': 'application/json' };
  if (id) return google(t, `/upload/drive/v3/files/${id}?uploadType=media`, { method: 'PATCH', headers: h, body: corpo });
  const l = 'aquarela' + crypto.randomUUID();
  return google(t, '/upload/drive/v3/files?uploadType=multipart', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + l },
    body: `--${l}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: ARQ, mimeType: 'application/json' })}\r\n--${l}\r\nContent-Type: application/json\r\n\r\n${corpo}\r\n--${l}--` });
}
// Só aceita o formato do curso.
function limpar(v) {
  if (!v || typeof v !== 'object' || ![1, 2, 3].includes(v.dia)) return null;
  const n = { dia: v.dia, ok: {}, quiz: {}, em: Number(v.em) || Date.now() };
  for (const k of Object.keys(v.ok || {})) if (/^d[123](s\d|e)$/.test(k) && v.ok[k] === true) n.ok[k] = true;
  for (const d of ['d1', 'd2', 'd3']) if (Array.isArray(v.quiz?.[d])) n.quiz[d] = v.quiz[d].slice(0, 5).filter(x => [0, 1, 2].includes(x));
  return n;
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url), volta = u.origin + '/api/volta', pronto = !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
    if (!u.pathname.startsWith('/api/')) {
      if (!env.FRONT) return new Response('<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Aquarela em 3 dias</title><body style="background:#fcf0ec;color:#46573a;font:20px Georgia,serif;text-align:center;padding:20vh 24px">O curso de aquarela está quase pronto.', { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
      if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 });
      const h = {}; for (const k of ['Accept', 'If-None-Match', 'If-Modified-Since']) if (req.headers.get(k)) h[k] = req.headers.get(k);
      return fetch(env.FRONT + u.pathname, { method: req.method, headers: h });
    }
    if (req.method !== 'GET' && req.headers.get('Origin') !== u.origin) return json({ erro: 'origem' }, 403);
    if (u.pathname === '/api/sair' && req.method === 'POST') return json({}, 200, cookie('sessao', '', 0));
    if (!pronto) return json({ pronto: false });

    if (u.pathname === '/api/entrar') {
      const st = b64(crypto.getRandomValues(new Uint8Array(24))), v = b64(crypto.getRandomValues(new Uint8Array(32)));
      const p = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: volta, response_type: 'code', scope: 'openid email ' + DRIVE, access_type: 'offline', prompt: 'consent select_account', state: st, code_challenge: b64(await crypto.subtle.digest('SHA-256', te.encode(v))), code_challenge_method: 'S256' });
      return ir('https://accounts.google.com/o/oauth2/v2/auth?' + p, [cookie('ida', await fechar(env, { st, v }), 600)]);
    }
    if (u.pathname === '/api/volta') {
      const i = await abrir(env, lerCookie(req, 'ida') || ''), fim = cookie('ida', '', 0);
      if (!i || i.st !== u.searchParams.get('state') || !u.searchParams.get('code')) return ir('/#login-cancelado', [fim]);
      const r = await pedirToken({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, code: u.searchParams.get('code'), code_verifier: i.v, redirect_uri: volta, grant_type: 'authorization_code' });
      if (!r.ok) return ir('/#login-falhou', [fim]);
      const j = await r.json();
      if (!j.refresh_token) return ir('/#login-falhou', [fim]);
      if (!(j.scope || '').split(' ').includes(DRIVE)) return ir('/#login-sem-drive', [fim]);
      let email = ''; try { email = JSON.parse(td.decode(de64(j.id_token.split('.')[1]))).email || ''; } catch {}
      return ir('/', [fim, cookie('sessao', await fechar(env, { rt: j.refresh_token, email }), 34560000)]);
    }
    const s = await abrir(env, lerCookie(req, 'sessao') || '');
    if (u.pathname === '/api/eu') return json({ pronto: true, email: s ? s.email || 'sua conta Google' : null });
    if (u.pathname !== '/api/progresso') return json({ erro: 'nada aqui' }, 404);
    if (!s) return json({ erro: 'entrar' }, 401);
    try {
      const t = await acesso(env, s.rt);
      if (req.method === 'GET') return json({ dados: limpar((await lerDrive(t)).dados) }, 200, cookie('sessao', lerCookie(req, 'sessao'), 34560000));
      if (req.method !== 'PUT') return json({}, 405);
      const txt = await req.text(); if (txt.length > 5000) return json({ erro: 'grande' }, 413);
      let b; try { b = JSON.parse(txt); } catch { return json({ erro: 'formato' }, 400); }
      const novo = limpar(b.dados); if (!novo) return json({ erro: 'formato' }, 400);
      const a = await lerDrive(t), atual = limpar(a.dados);
      if (atual && atual.em !== b.base) return json({ dados: atual }, 409); // outro aparelho salvou antes
      await gravarDrive(t, a.id, novo);
      return json({ em: novo.em });
    } catch (e) {
      if (e?.sessao) { vivos.delete(s.rt); return json({ erro: 'entrar' }, 401, cookie('sessao', '', 0)); }
      console.error(e?.message); return json({ erro: 'drive' }, 502);
    }
  }
};
