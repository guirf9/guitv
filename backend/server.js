const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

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
  'Canal.11.HD.pt',
  'Porto.Canal.HD.pt',
  'RTP.1.HD.pt',
  'RTP.2.HD.pt',
  'RTP.Notícias.HD.pt',
  'TVI.HD.pt',
  'TVI.Reality.HD.pt',
  'V+TVI.pt'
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

const standingsCache = new Map();
const STANDINGS_TTL_MS = 10 * 60 * 1000;
const scoresCache = new Map();
const SCORES_TTL_MS = 60 * 1000;

async function getLiveScores(sportPath) {
  const normalized = sportPath && !sportPath.includes('/') ? `soccer/${sportPath}` : sportPath;
  const cleanPath = ALLOWED_STANDINGS_PATHS.has(normalized) ? normalized : 'soccer/por.1';
  const now = Date.now();
  const cached = scoresCache.get(cleanPath);
  if (cached && now - cached.fetchedAt < SCORES_TTL_MS) {
    return cached.data;
  }

  const url = `https://site.api.espn.com/apis/site/v2/sports/${cleanPath}/scoreboard`;
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Scores HTTP ${res.status}`);
    const json = await res.json();
    const events = (json.events || []).map((ev) => {
      const comp = ev.competitions?.[0] || {};
      const competitors = comp.competitors || [];
      const home = competitors.find((c) => c.homeAway === 'home') || competitors[0] || {};
      const away = competitors.find((c) => c.homeAway === 'away') || competitors[1] || {};
      const st = ev.status?.type || {};
      return {
        id: ev.id,
        date: ev.date,
        state: st.state || 'pre', // 'pre', 'in', 'post'
        detail: st.shortDetail || st.description || '',
        home: {
          name: home.team?.shortDisplayName || home.team?.displayName || '-',
          logo: home.team?.logo || '',
          score: home.score ?? ''
        },
        away: {
          name: away.team?.shortDisplayName || away.team?.displayName || '-',
          logo: away.team?.logo || '',
          score: away.score ?? ''
        }
      };
    });

    const data = {
      path: cleanPath,
      leagueName: json.leagues?.[0]?.name || cleanPath,
      events
    };
    scoresCache.set(cleanPath, { fetchedAt: now, data });
    return data;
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
      pos: Number(getStat(stats, ['rank', 'playoffSeed'])) || idx + 1,
      name: entry.team?.displayName || entry.athlete?.displayName || entry.team?.name || '-',
      logo: entry.team?.logos?.[0]?.href || entry.athlete?.flag?.href || '',
      played: isSoccer ? getStat(stats, ['gamesPlayed']) : isRacing ? getStat(stats, ['starts', 'wins']) : getStat(stats, ['gamesPlayed', 'wins']),
      wins: getStat(stats, ['wins']),
      draws: isSoccer ? getStat(stats, ['ties']) : '-',
      losses: getStat(stats, ['losses']),
      gd: isSoccer ? getStat(stats, ['pointDifferential']) : getStat(stats, ['differential', 'winPercent']),
      pts: isSoccer
        ? getStat(stats, ['points'])
        : isRacing
          ? getStat(stats, ['championshipPts', 'points'])
          : getStat(stats, ['winPercent', 'points'])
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

  const url = `https://site.api.espn.com/apis/v2/sports/${cleanPath}/standings`;
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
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
    try {
      const scores = await getLiveScores(sportPath);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify(scores));
    } catch (err) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: 'Falha ao obter resultados: ' + err.message }));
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
