const zlib = require('zlib');

const EPG_URL = 'https://epgshare01.online/epgshare01/epg_ripper_PT1.xml.gz';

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

let cache = { fetchedAt: 0, data: null };

function decodeXmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function parseXmltvDate(raw) {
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

exports.handler = async () => {
  const now = Date.now();
  if (cache.data && now - cache.fetchedAt < 15 * 60 * 1000) {
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=900'
      },
      body: JSON.stringify({ updatedAt: cache.fetchedAt, channels: cache.data })
    };
  }

  try {
    const res = await fetch(EPG_URL);
    if (!res.ok) throw new Error(`EPG HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const xml = zlib.gunzipSync(buf).toString('utf8');
    const parsed = parseEpgXml(xml);
    cache = { fetchedAt: now, data: parsed };

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=900'
      },
      body: JSON.stringify({ updatedAt: now, channels: parsed })
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ error: 'Falha ao obter programação real: ' + err.message })
    };
  }
};
