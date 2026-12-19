const crypto = require('crypto');

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '';
const AUTH_SECRET = process.env.GUITV_AUTH_SECRET || SUPABASE_KEY || 'guitv-default-secret';

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function createAuthToken(username) {
  const payload = Buffer.from(JSON.stringify({ u: username, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAuthToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')).u || null;
  } catch {
    return null;
  }
}

async function sbFetch(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch {}
  return { ok: res.ok, status: res.status, json, text };
}

function jsonResp(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    },
    body: JSON.stringify(body)
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return jsonResp(204, {});

  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return jsonResp(503, {
      error: 'Base de dados pública não configurada (define SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no Netlify).'
    });
  }

  const route = (event.path || '').replace(/^.*\/auth/, '');
  let body = {};
  try { body = event.body ? JSON.parse(event.body) : {}; } catch {}

  try {
    if (route === '/register' && event.httpMethod === 'POST') {
      const username = String(body.username || '').trim().toLowerCase();
      const password = String(body.password || '');
      const displayName = String(body.name || username).trim().slice(0, 28) || username;
      if (username.length < 3 || password.length < 4) {
        return jsonResp(400, { error: 'Utilizador (mín. 3 chars) e palavra-passe (mín. 4 chars) obrigatórios.' });
      }

      const existing = await sbFetch(`guitv_accounts?username=eq.${encodeURIComponent(username)}&select=username`);
      if (existing.ok && Array.isArray(existing.json) && existing.json.length > 0) {
        return jsonResp(409, { error: 'Este nome de utilizador já existe.' });
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const userData = body.userData || {
        profile: { name: displayName, bio: '', avatar: '👤', avatarUrl: '', defaultLeague: 'all' },
        favTeams: [],
        favMatches: [],
        favorites: [],
        reminders: []
      };
      if (userData.profile) userData.profile.name = displayName;

      const ins = await sbFetch('guitv_accounts', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          username,
          salt,
          password_hash: hashPassword(password, salt),
          user_data: userData
        })
      });
      if (!ins.ok) return jsonResp(502, { error: 'Erro ao gravar conta na base de dados.' });
      return jsonResp(201, { token: createAuthToken(username), username, userData });
    }

    if (route === '/login' && event.httpMethod === 'POST') {
      const username = String(body.username || '').trim().toLowerCase();
      const password = String(body.password || '');
      const found = await sbFetch(`guitv_accounts?username=eq.${encodeURIComponent(username)}&select=username,salt,password_hash,user_data`);
      const acc = found.ok && Array.isArray(found.json) ? found.json[0] : null;
      if (!acc) return jsonResp(401, { error: 'Utilizador ou palavra-passe inválidos.' });

      const hash = Buffer.from(hashPassword(password, acc.salt), 'hex');
      const expected = Buffer.from(acc.password_hash, 'hex');
      if (hash.length !== expected.length || !crypto.timingSafeEqual(hash, expected)) {
        return jsonResp(401, { error: 'Utilizador ou palavra-passe inválidos.' });
      }
      return jsonResp(200, { token: createAuthToken(username), username, userData: acc.user_data || {} });
    }

    const hdrs = event.headers || {};
    const authHdr = hdrs.authorization || hdrs.Authorization || '';
    const token = authHdr.startsWith('Bearer ') ? authHdr.slice(7).trim() : '';
    const username = verifyAuthToken(token);
    if (!username) return jsonResp(401, { error: 'Sessão inválida ou expirada.' });

    if (route === '/me' && event.httpMethod === 'GET') {
      const found = await sbFetch(`guitv_accounts?username=eq.${encodeURIComponent(username)}&select=username,user_data`);
      const acc = found.ok && Array.isArray(found.json) ? found.json[0] : null;
      if (!acc) return jsonResp(401, { error: 'Conta não encontrada.' });
      return jsonResp(200, { username, userData: acc.user_data || {} });
    }

    if (route === '/sync' && event.httpMethod === 'POST') {
      const upd = await sbFetch(`guitv_accounts?username=eq.${encodeURIComponent(username)}`, {
        method: 'PATCH',
        body: JSON.stringify({ user_data: body.userData || {}, updated_at: new Date().toISOString() })
      });
      if (!upd.ok) return jsonResp(502, { error: 'Falha ao sincronizar dados.' });
      return jsonResp(200, { ok: true, username });
    }

    return jsonResp(404, { error: 'Rota de autenticação desconhecida.' });
  } catch (err) {
    return jsonResp(500, { error: err.message });
  }
};
