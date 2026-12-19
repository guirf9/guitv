const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

// Load local .env file if present (for localhost Supabase credentials)
(function loadLocalEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && !process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch (_) {}
})();

const USERS_FILE = path.join(__dirname, '.users.json');
const AUTH_SECRET = process.env.GUITV_AUTH_SECRET || crypto.createHash('sha256').update(__dirname + '-guitv-secret').digest('hex');

function loadUsersStore() {
  try {
    if (fs.existsSync(USERS_FILE)) return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
  } catch {}
  return {};
}

function saveUsersStore(store) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(store, null, 2));
}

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

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > 512 * 1024) return reject(new Error('Payload too large'));
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const rtpHttpsAgent = new https.Agent({
  keepAlive: true,
  maxSockets: 16,
  minVersion: 'TLSv1.2',
  maxVersion: 'TLSv1.2'
});
const streamHttpsAgent = new https.Agent({
  keepAlive: true,
  maxSockets: 16
});

const PORT = process.env.PORT || 3000;
const EPG_URL = 'https://epgshare01.online/epgshare01/epg_ripper_PT1.xml.gz';
const CACHE_TTL_MS = 15 * 60 * 1000;
const EPG_CACHE_FILE = path.join(__dirname, '.epg_cache.json');

const TARGET_EPG_IDS = new Set([
  'SPORT.TV1.HD.pt',
  'SPORT.TV2.HD.pt',
  'SPORT.TV3.HD.pt',
  'SPORT.TV4.HD.pt',
  'SPORT.TV5.HD.pt',
  'Sport.TV.6.HD.pt',
  'BTV1.HD.pt',
  'Sporting.TV.HD.pt',
  'DAZN.1.pt',
  'DAZN.2.pt',
  'DAZN.3.pt',
  'DAZN.4.pt',
  'DAZN.5.pt',
  'Canal.11.HD.pt',
  'Porto.Canal.HD.pt',
  'RTP.1.HD.pt',
  'RTP.2.HD.pt',
  'RTP.Notícias.HD.pt',
  'TVI.HD.pt',
  'TVI.Reality.HD.pt',
  'V+TVI.pt',
  'CNN.Portugal.HD.pt',
  'Euronews.pt',
  'SIC.HD.pt'
]);

let epgCache = {
  fetchedAt: 0,
  data: null
};

function decodeXmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function parseXmltvDate(raw) {
  // Format: 20261217183000 +0000
  const m = raw.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s*([+-]\d{4})?$/);
  if (!m) return 0;
  const iso = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`;
  const tz = m[7] ? `${m[7].slice(0, 3)}:${m[7].slice(3)}` : 'Z';
  return Date.parse(iso + tz);
}

function parseEpgXml(xml) {
  const result = {};
  for (const id of TARGET_EPG_IDS) result[id] = [];

  const progRegex = /<programme\s+start="([^"]+)"\s+stop="([^"]+)"\s+channel="([^"]+)"[^>]*>([\s\S]*?)<\/programme>/g;
  let match;
  while ((match = progRegex.exec(xml)) !== null) {
    const channelId = match[3];
    if (!TARGET_EPG_IDS.has(channelId)) continue;

    const startMs = parseXmltvDate(match[1]);
    const stopMs = parseXmltvDate(match[2]);
    if (!startMs || !stopMs) continue;

    const body = match[4];
    const titleMatch = body.match(/<title[^>]*>([\s\S]*?)<\/title>/);
    const subMatch = body.match(/<sub-title[^>]*>([\s\S]*?)<\/sub-title>/);
    const catMatch = body.match(/<category[^>]*>([\s\S]*?)<\/category>/);

    result[channelId].push({
      startMs,
      stopMs,
      title: titleMatch ? decodeXmlEntities(titleMatch[1].trim()) : '',
      subtitle: subMatch ? decodeXmlEntities(subMatch[1].trim()) : '',
      category: catMatch ? decodeXmlEntities(catMatch[1].trim()) : ''
    });
  }

  for (const id of Object.keys(result)) {
    result[id].sort((a, b) => a.startMs - b.startMs);
  }

  return result;
}

async function getLiveEpg() {
  const now = Date.now();
  if (epgCache.data && now - epgCache.fetchedAt < CACHE_TTL_MS) {
    return epgCache;
  }

  try {
    if (fs.existsSync(EPG_CACHE_FILE)) {
      const disk = JSON.parse(fs.readFileSync(EPG_CACHE_FILE, 'utf8'));
      if (disk && disk.data && now - disk.fetchedAt < CACHE_TTL_MS) {
        epgCache = disk;
        return epgCache;
      }
    }
  } catch { }

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 45000);
  try {
    const res = await fetch(EPG_URL, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`EPG HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const xml = zlib.gunzipSync(buf).toString('utf8');
    const parsed = parseEpgXml(xml);
    epgCache = { fetchedAt: now, data: parsed };
    try {
      fs.writeFileSync(EPG_CACHE_FILE, JSON.stringify(epgCache));
    } catch { }
    return epgCache;
  } finally {
    clearTimeout(timeout);
  }
}

const ALLOWED_STANDINGS_PATHS = new Set([
  'soccer/por.1',
  'soccer/eng.1',
  'soccer/esp.1',
  'soccer/ita.1',
  'soccer/ger.1',
  'soccer/fra.1',
  'soccer/ned.1',
  'soccer/tur.1',
  'soccer/bra.1',
  'soccer/usa.1',
  'soccer/uefa.champions',
  'soccer/uefa.europa',
  'basketball/nba',
  'basketball/wnba',
  'football/nfl',
  'hockey/nhl',
  'baseball/mlb',
  'racing/f1'
]);

const ESPN_HEADERS = { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' };
const standingsCache = new Map();
const STANDINGS_TTL_MS = 10 * 60 * 1000;
const scoresCache = new Map();
const SCORES_TTL_MS = 30 * 1000;

async function getLiveScores(sportPath, dates = '') {
  const normalized = sportPath && !sportPath.includes('/') ? `soccer/${sportPath}` : sportPath;
  const cleanPath = ALLOWED_STANDINGS_PATHS.has(normalized) ? normalized : 'soccer/por.1';
  const cleanDates = (dates || '').replace(/[^0-9]/g, '');
  const cacheKey = `${cleanPath}|${cleanDates}`;
  const now = Date.now();
  const cached = scoresCache.get(cacheKey);
  if (cached && now - cached.fetchedAt < SCORES_TTL_MS) {
    return cached.data;
  }

  const dateQuery = cleanDates.length === 8 ? `?dates=${cleanDates}` : '';
  const url = `https://site.web.api.espn.com/apis/site/v2/sports/${cleanPath}/scoreboard${dateQuery}`;
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: ESPN_HEADERS });
    if (!res.ok) throw new Error(`Scores HTTP ${res.status}`);
    const json = await res.json();
    const leagueName = json.leagues?.[0]?.name || cleanPath;
    const leagueLogo = json.leagues?.[0]?.logos?.[0]?.href || '';
    const events = (json.events || []).map((ev) => {
      const comp = ev.competitions?.[0] || {};
      const competitors = comp.competitors || [];
      const home = competitors.find((c) => c.homeAway === 'home') || competitors[0] || {};
      const away = competitors.find((c) => c.homeAway === 'away') || competitors[1] || {};
      const st = ev.status?.type || {};
      return {
        id: ev.id,
        path: cleanPath,
        leagueName,
        leagueLogo,
        date: ev.date,
        state: st.state || 'pre',
        detail: st.shortDetail || st.description || '',
        clock: ev.status?.displayClock || '',
        venue: comp.venue?.fullName || '',
        home: {
          id: home.team?.id || '',
          name: home.team?.shortDisplayName || home.team?.displayName || '-',
          logo: home.team?.logo || '',
          score: home.score ?? '',
          winner: Boolean(home.winner),
          form: home.form || ''
        },
        away: {
          id: away.team?.id || '',
          name: away.team?.shortDisplayName || away.team?.displayName || '-',
          logo: away.team?.logo || '',
          score: away.score ?? '',
          winner: Boolean(away.winner),
          form: away.form || ''
        }
      };
    });

    const data = { path: cleanPath, leagueName, leagueLogo, events };
    scoresCache.set(cacheKey, { fetchedAt: now, data });
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

async function getMatchSummary(sportPath, eventId) {
  const normalized = sportPath && !sportPath.includes('/') ? `soccer/${sportPath}` : sportPath;
  const cleanPath = ALLOWED_STANDINGS_PATHS.has(normalized) ? normalized : 'soccer/por.1';
  const cleanEvent = (eventId || '').replace(/[^0-9]/g, '');
  const url = `https://site.web.api.espn.com/apis/site/v2/sports/${cleanPath}/summary?event=${cleanEvent}`;
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: ESPN_HEADERS });
    if (!res.ok) throw new Error(`Summary HTTP ${res.status}`);
    const json = await res.json();
    const comp = json.header?.competitions?.[0] || {};
    const competitors = comp.competitors || [];
    const home = competitors.find((c) => c.homeAway === 'home') || competitors[0] || {};
    const away = competitors.find((c) => c.homeAway === 'away') || competitors[1] || {};
    const st = comp.status?.type || {};

    const keyEvents = (json.keyEvents || []).map((k) => ({
      clock: k.clock?.displayValue || '',
      type: k.type?.text || k.type?.type || '',
      text: k.text || k.shortText || '',
      isHome: k.team?.id && k.team.id === home.id,
      scoringPlay: Boolean(k.scoringPlay),
      redCard: /red/i.test(k.type?.text || ''),
      yellowCard: /yellow/i.test(k.type?.text || '')
    }));

    const boxTeams = json.boxscore?.teams || [];
    const homeBox = boxTeams.find((t) => t.team?.id === home.id) || boxTeams[0] || {};
    const awayBox = boxTeams.find((t) => t.team?.id === away.id) || boxTeams[1] || {};
    const awayStatsMap = new Map((awayBox.statistics || []).map((s) => [s.name || s.label, s.displayValue ?? '-']));
    const stats =
      st.state === 'pre'
        ? []
        : (homeBox.statistics || []).map((s) => ({
            name: s.label || s.name,
            home: s.displayValue ?? '-',
            away: awayStatsMap.get(s.name || s.label) ?? '-'
          }));

    const rosters = (json.rosters || []).map((r) => ({
      teamName: r.team?.displayName || '',
      isHome: r.homeAway === 'home' || r.team?.id === home.id,
      formation: r.formation || '',
      players: (r.roster || []).slice(0, 22).map((p) => ({
        name: p.athlete?.displayName || p.athlete?.shortName || '-',
        jersey: p.jersey || '',
        position: p.position?.abbreviation || '',
        starter: Boolean(p.starter)
      }))
    }));

    const lastFive = (json.lastFiveGames || []).map((lf) => ({
      teamName: lf.team?.displayName || '',
      isHome: lf.team?.id === home.id,
      events: (lf.events || []).slice(0, 5).map((e) => ({
        result: e.gameResult || '',
        score: e.score || '',
        opponent: e.opponent?.abbreviation || e.opponent?.displayName || '',
        date: e.gameDate || ''
      }))
    }));

    const h2hSeries = (json.seasonseries || []).find((s) => s.type === 'head-to-head') || json.seasonseries?.[0];
    const h2h = h2hSeries
      ? {
          summary: h2hSeries.summary || h2hSeries.shortSummary || '',
          events: (h2hSeries.events || []).slice(0, 8).map((ev) => {
            const cs = ev.competitors || [];
            const h = cs.find((c) => c.homeAway === 'home') || cs[0] || {};
            const a = cs.find((c) => c.homeAway === 'away') || cs[1] || {};
            return {
              date: ev.date || '',
              competition: ev.competitionName || '',
              home: { name: h.team?.displayName || h.team?.abbreviation || '-', logo: h.team?.logo || '', score: h.score ?? '-', winner: Boolean(h.winner) },
              away: { name: a.team?.displayName || a.team?.abbreviation || '-', logo: a.team?.logo || '', score: a.score ?? '-', winner: Boolean(a.winner) }
            };
          })
        }
      : null;

    const leaders = (json.leaders || []).map((t) => ({
      teamName: t.team?.displayName || '',
      categories: (t.leaders || []).slice(0, 2).map((cat) => ({
        name: cat.displayName || cat.name || '',
        items: (cat.leaders || []).slice(0, 3).map((l) => ({
          name: l.athlete?.shortName || l.athlete?.displayName || '-',
          jersey: l.athlete?.jersey || '',
          value: l.mainStat?.value || l.displayValue || '-',
          summary: l.summary || ''
        }))
      }))
    }));

    return {
      id: cleanEvent,
      path: cleanPath,
      leagueName: json.header?.league?.name || cleanPath,
      date: comp.date || '',
      state: st.state || 'pre',
      detail: st.shortDetail || st.description || '',
      venue: json.gameInfo?.venue?.fullName || '',
      city: json.gameInfo?.venue?.address?.city || '',
      attendance: json.gameInfo?.attendance || null,
      home: {
        id: home.id || '',
        name: home.team?.displayName || home.team?.shortDisplayName || '-',
        logo: home.team?.logos?.[0]?.href || '',
        score: home.score ?? ''
      },
      away: {
        id: away.id || '',
        name: away.team?.displayName || away.team?.shortDisplayName || '-',
        logo: away.team?.logos?.[0]?.href || '',
        score: away.score ?? ''
      },
      keyEvents,
      stats,
      rosters,
      lastFive,
      h2h,
      leaders
    };
  } finally {
    clearTimeout(timeout);
  }
}

function mapStandingsEntries(entries, sportPath) {
  const getStat = (stats, names) => {
    for (const n of names) {
      const s = (stats || []).find((x) => x.name === n);
      if (s) return s.displayValue ?? s.value ?? '-';
    }
    return '-';
  };

  const rows = (entries || []).map((entry, idx) => {
    const stats = entry.stats || [];
    const isSoccer = sportPath.startsWith('soccer/');
    const isRacing = sportPath.startsWith('racing/');

    return {
      id: entry.team?.id || '',
      pos: Number(getStat(stats, ['rank', 'playoffSeed'])) || idx + 1,
      rankChange: Number(getStat(stats, ['rankChange'])) || 0,
      name: entry.team?.displayName || entry.athlete?.displayName || entry.team?.name || '-',
      shortName: entry.team?.shortDisplayName || entry.team?.abbreviation || '',
      logo: entry.team?.logos?.[0]?.href || entry.athlete?.flag?.href || '',
      played: isSoccer ? getStat(stats, ['gamesPlayed']) : isRacing ? getStat(stats, ['starts', 'wins']) : getStat(stats, ['gamesPlayed', 'wins']),
      wins: getStat(stats, ['wins']),
      draws: isSoccer ? getStat(stats, ['ties']) : '-',
      losses: getStat(stats, ['losses']),
      gf: isSoccer ? getStat(stats, ['pointsFor']) : '-',
      ga: isSoccer ? getStat(stats, ['pointsAgainst']) : '-',
      gd: isSoccer ? getStat(stats, ['pointDifferential']) : getStat(stats, ['differential', 'winPercent']),
      pts: isSoccer
        ? getStat(stats, ['points'])
        : isRacing
          ? getStat(stats, ['championshipPts', 'points'])
          : getStat(stats, ['winPercent', 'points']),
      note: entry.note
        ? {
            color: entry.note.color || '',
            description: entry.note.description || ''
          }
        : null
    };
  });

  rows.sort((a, b) => a.pos - b.pos);
  return rows;
}

async function getLiveStandings(sportPath) {
  const normalized = sportPath && !sportPath.includes('/') ? `soccer/${sportPath}` : sportPath;
  const cleanPath = ALLOWED_STANDINGS_PATHS.has(normalized) ? normalized : 'soccer/por.1';
  const now = Date.now();
  const cached = standingsCache.get(cleanPath);
  if (cached && now - cached.fetchedAt < STANDINGS_TTL_MS) {
    return cached.data;
  }

  const url = `https://site.web.api.espn.com/apis/v2/sports/${cleanPath}/standings`;
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: ESPN_HEADERS });
    if (!res.ok) throw new Error(`Standings HTTP ${res.status}`);
    const json = await res.json();

    const groups = [];
    if (Array.isArray(json.children) && json.children.length) {
      for (const child of json.children) {
        const entries = child.standings?.entries || [];
        if (entries.length) {
          groups.push({
            groupName: child.name || child.shortName || '',
            rows: mapStandingsEntries(entries, cleanPath)
          });
        }
      }
    } else if (json.standings?.entries?.length) {
      groups.push({
        groupName: '',
        rows: mapStandingsEntries(json.standings.entries, cleanPath)
      });
    }

    const data = {
      path: cleanPath,
      leagueName: json.name || (cleanPath === 'racing/f1' ? 'Fórmula 1' : cleanPath),
      groups
    };
    standingsCache.set(cleanPath, { fetchedAt: now, data });
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

const server = http.createServer(async (req, res) => {
  const safePath = req.url.split('?')[0];

  if (safePath === '/api/epg') {
    try {
      const epg = await getLiveEpg();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ updatedAt: epg.fetchedAt, channels: epg.data }));
    } catch (err) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: 'Falha ao obter programação real: ' + err.message }));
    }
  }

  if (safePath === '/api/standings') {
    const urlObj = new URL(req.url, `http://localhost:${PORT}`);
    const sportPath = urlObj.searchParams.get('path') || 'soccer/por.1';
    try {
      const standings = await getLiveStandings(sportPath);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify(standings));
    } catch (err) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: 'Falha ao obter classificação real: ' + err.message }));
    }
  }

  if (safePath === '/api/scores') {
    const urlObj = new URL(req.url, `http://localhost:${PORT}`);
    const sportPath = urlObj.searchParams.get('path') || 'soccer/por.1';
    const eventId = urlObj.searchParams.get('event') || '';
    const teamId = urlObj.searchParams.get('team') || '';
    const dates = urlObj.searchParams.get('dates') || '';
    try {
      if (teamId) {
        const scoresHandler = require('./netlify/functions/scores').handler;
        const out = await scoresHandler({ queryStringParameters: { path: sportPath, team: teamId } });
        res.writeHead(out.statusCode || 200, out.headers || { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(out.body);
      }
      const scores = eventId ? await getMatchSummary(sportPath, eventId) : await getLiveScores(sportPath, dates);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify(scores));
    } catch (err) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: 'Falha ao obter resultados: ' + err.message }));
    }
  }

  if (safePath.startsWith('/api/auth/')) {
    if (process.env.SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY)) {
      try {
        const rawBody = ['POST', 'PATCH', 'PUT'].includes(req.method) ? JSON.stringify(await readJsonBody(req)) : '';
        const authHandler = require('./netlify/functions/auth').handler;
        const out = await authHandler({
          httpMethod: req.method,
          path: safePath,
          headers: req.headers,
          body: rawBody
        });
        res.writeHead(out.statusCode || 200, out.headers || { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(out.body);
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ error: err.message }));
      }
    }

    const sendJson = (code, obj) => {
      res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify(obj));
    };

    try {
      if (safePath === '/api/auth/register' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const username = String(body.username || '').trim().toLowerCase();
        const password = String(body.password || '');
        const displayName = String(body.name || '').trim();
        const reserved = new Set(['admin', 'root', 'support', 'suporte', 'guitv', 'system', 'mod', 'moderador']);
        let regError = null;
        if (!displayName || displayName.length < 2 || displayName.length > 28) {
          regError = 'O nome deve ter entre 2 e 28 caracteres.';
        } else if (username.length < 3 || username.length > 20) {
          regError = 'O utilizador deve ter entre 3 e 20 caracteres.';
        } else if (!/^[a-z0-9][a-z0-9._-]{1,18}[a-z0-9]$/.test(username)) {
          regError = 'O utilizador só pode conter letras, números, ".", "_" ou "-" (sem espaços nem símbolos no início/fim).';
        } else if (reserved.has(username)) {
          regError = 'Este nome de utilizador está reservado.';
        } else if (password.length < 6 || password.length > 64) {
          regError = 'A palavra-passe deve ter entre 6 e 64 caracteres.';
        } else if (/\s/.test(password)) {
          regError = 'A palavra-passe não pode conter espaços.';
        } else if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
          regError = 'A palavra-passe deve incluir pelo menos 1 letra e 1 número.';
        } else if (password.toLowerCase() === username) {
          regError = 'A palavra-passe não pode ser igual ao nome de utilizador.';
        }
        if (regError) {
          return sendJson(400, { error: regError });
        }
        const store = loadUsersStore();
        if (store[username]) {
          return sendJson(409, { error: 'Este nome de utilizador já existe.' });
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
        store[username] = {
          username,
          salt,
          passwordHash: hashPassword(password, salt),
          createdAt: Date.now(),
          userData
        };
        saveUsersStore(store);
        return sendJson(201, { token: createAuthToken(username), username, userData });
      }

      if (safePath === '/api/auth/login' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const username = String(body.username || '').trim().toLowerCase();
        const password = String(body.password || '');
        const store = loadUsersStore();
        const acc = store[username];
        if (!acc) return sendJson(401, { error: 'Utilizador ou palavra-passe inválidos.' });
        const hash = Buffer.from(hashPassword(password, acc.salt), 'hex');
        const expected = Buffer.from(acc.passwordHash, 'hex');
        if (hash.length !== expected.length || !crypto.timingSafeEqual(hash, expected)) {
          return sendJson(401, { error: 'Utilizador ou palavra-passe inválidos.' });
        }
        return sendJson(200, { token: createAuthToken(username), username, userData: acc.userData });
      }

      const authHdr = req.headers.authorization || '';
      const token = authHdr.startsWith('Bearer ') ? authHdr.slice(7).trim() : '';
      const username = verifyAuthToken(token);
      if (!username) return sendJson(401, { error: 'Sessão inválida ou expirada.' });
      const store = loadUsersStore();
      const acc = store[username];
      if (!acc) return sendJson(401, { error: 'Conta não encontrada.' });

      if (safePath === '/api/auth/me' && req.method === 'GET') {
        return sendJson(200, { username, userData: acc.userData });
      }

      if (safePath === '/api/auth/sync' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (body.userData && typeof body.userData === 'object') {
          acc.userData = body.userData;
          saveUsersStore(store);
        }
        return sendJson(200, { ok: true, username });
      }

      return sendJson(404, { error: 'Rota de autenticação desconhecida.' });
    } catch (err) {
      return sendJson(400, { error: err.message });
    }
  }

  if (safePath === '/api/health') {
    const urlObj = new URL(req.url, `http://localhost:${PORT}`);
    const urlsParam = urlObj.searchParams.get('urls') || '';
    try {
      const healthHandler = require('./netlify/functions/health').handler;
      const out = await healthHandler({ queryStringParameters: { urls: urlsParam } });
      res.writeHead(out.statusCode || 200, out.headers || { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(out.body);
    } catch (err) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: 'Health check error: ' + err.message }));
    }
  }

  if (safePath === '/api/stream') {
    const ALLOWED_STREAM_HOSTS = new Set([
      'streaming-live.rtp.pt',
      'production-fast-sic.content.okast.tv',
      'sic.live.impresa.pt',
      'sicnot.live.impresa.pt',
      'e3be9ac5.wurl.com',
      '6e52fb8b.wurl.com',
      'f7ccf7fc.wurl.com'
    ]);
    const urlObj = new URL(req.url, `http://localhost:${PORT}`);
    const rawUrl = urlObj.searchParams.get('url');
    if (!rawUrl) {
      res.writeHead(400);
      return res.end('Missing url');
    }
    let target;
    try {
      target = new URL(rawUrl);
    } catch {
      res.writeHead(400);
      return res.end('Invalid url');
    }
    if (!['http:', 'https:'].includes(target.protocol) || !ALLOWED_STREAM_HOSTS.has(target.hostname)) {
      res.writeHead(403);
      return res.end('Host not allowed');
    }
    const streamHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept: '*/*'
    };
    if (!target.hostname.endsWith('rtp.pt') && !target.hostname.endsWith('wurl.com')) {
      streamHeaders.Origin = 'https://opto.sic.pt';
      streamHeaders.Referer = 'https://opto.sic.pt/';
    }

    const requestStream = (urlStr, redirectsLeft = 4) =>
      new Promise((resolve, reject) => {
        const u = new URL(urlStr);
        const mod = u.protocol === 'https:' ? https : http;
        const opts = {
          headers: streamHeaders,
          timeout: 12000
        };
        if (u.protocol === 'https:') {
          opts.agent = u.hostname.endsWith('rtp.pt') ? rtpHttpsAgent : streamHttpsAgent;
        }
        const rq = mod.get(u, opts, (upstreamRes) => {
          const code = upstreamRes.statusCode || 502;
          if ([301, 302, 303, 307, 308].includes(code) && upstreamRes.headers.location && redirectsLeft > 0) {
            upstreamRes.resume();
            const nextUrl = new URL(upstreamRes.headers.location, u).toString();
            return requestStream(nextUrl, redirectsLeft - 1).then(resolve, reject);
          }
          resolve({ upstreamRes, finalUrl: u.toString() });
        });
        rq.on('timeout', () => {
          rq.destroy(new Error('Upstream timeout'));
        });
        rq.on('error', reject);
      });

    try {
      const { upstreamRes, finalUrl } = await requestStream(target.toString());
      const statusCode = upstreamRes.statusCode || 502;
      const ct = String(upstreamRes.headers['content-type'] || '');

      if (statusCode < 200 || statusCode >= 300) {
        upstreamRes.resume();
        res.writeHead(statusCode, { 'Access-Control-Allow-Origin': '*' });
        return res.end(`Upstream HTTP ${statusCode}`);
      }

      const isPlaylist = target.pathname.toLowerCase().includes('.m3u8') || ct.includes('mpegurl');
      if (isPlaylist) {
        const chunks = [];
        for await (const chunk of upstreamRes) chunks.push(chunk);
        const text = Buffer.concat(chunks).toString('utf8');
        const rewritten = text
          .split('\n')
          .map((line) => {
            const tr = line.trim();
            if (!tr) return line;
            if (tr.startsWith('#')) {
              return line.replace(/URI="([^"]+)"/gi, (_, u) => {
                try {
                  return `URI="/api/stream?url=${encodeURIComponent(new URL(u, finalUrl).toString())}"`;
                } catch {
                  return `URI="${u}"`;
                }
              });
            }
            try {
              return `/api/stream?url=${encodeURIComponent(new URL(tr, finalUrl).toString())}`;
            } catch {
              return line;
            }
          })
          .join('\n');
        res.writeHead(200, {
          'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-cache'
        });
        return res.end(rewritten);
      }

      res.writeHead(200, {
        'Content-Type': ct || 'video/mp2t',
        'Access-Control-Allow-Origin': '*'
      });
      return upstreamRes.pipe(res);
    } catch (err) {
      res.writeHead(502, { 'Access-Control-Allow-Origin': '*' });
      return res.end(`Proxy error: ${err.message}`);
    }
  }

  let filePath = path.join(__dirname, safePath === '/' ? 'index.html' : safePath);

  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('404 Not Found');
      }
      res.writeHead(500);
      return res.end('Server Error');
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`guiTV a correr em http://localhost:${PORT}`);
});
