const https = require('https');

const ALLOWED_DOMAINS = [
  'wideiptv.top',
  'dlstreams.pk',
  'sportsoonline.click',
  'w6.sportsonliine.click',
  'v2.rdembed.sbs',
  'tvdesporto.live',
  'meteflix.pro',
  'cloudfront.net',
  'fastly.net',
  'raw.githubusercontent.com',
  'github.com',
  'wurl.com',
  'jmp2.uk',
  'streaming-live.rtp.pt'
];

const healthCache = new Map();
const HEALTH_TTL_MS = 4 * 60 * 1000;

function isAllowedUrl(raw) {
  try {
    const u = new URL(raw);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    return ALLOWED_DOMAINS.some((d) => u.hostname === d || u.hostname.endsWith('.' + d));
  } catch {
    return false;
  }
}

function fetchRtpTls12(urlStr) {
  return new Promise((resolve) => {
    const u = new URL(urlStr);
    const rq = https.get(
      u,
      {
        minVersion: 'TLSv1.2',
        maxVersion: 'TLSv1.2',
        timeout: 4500,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36',
          Accept: '*/*'
        }
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => {
          chunks.push(c);
          if (chunks.length > 8) res.destroy();
        });
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          resolve((res.statusCode || 500) < 300 && text.includes('#EXTM3U'));
        });
      }
    );
    rq.on('timeout', () => {
      rq.destroy();
      resolve(false);
    });
    rq.on('error', () => resolve(false));
  });
}

async function checkSingleUrl(rawUrl) {
  if (!isAllowedUrl(rawUrl)) return false;
  const now = Date.now();
  const cached = healthCache.get(rawUrl);
  if (cached && now - cached.checkedAt < HEALTH_TTL_MS) {
    return cached.ok;
  }

  let ok = false;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4500);
  try {
    const u = new URL(rawUrl);
    if (u.hostname.endsWith('rtp.pt')) {
      ok = await fetchRtpTls12(rawUrl);
    } else {
      const res = await fetch(rawUrl, {
        signal: ctrl.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36',
          Accept: '*/*'
        },
        redirect: 'follow'
      });

      if (!res.ok) {
        ok = false;
      } else if (u.pathname.toLowerCase().includes('.m3u8')) {
        const text = await res.text();
        ok = text.includes('#EXTM3U');
      } else if (u.hostname === 'wideiptv.top') {
        const html = await res.text();
        const idx = html.indexOf('streamUrl:');
        if (idx !== -1) {
          const internalUrl = html.slice(idx, idx + 320).split('"')[1]?.replace(/\\\//g, '/');
          if (internalUrl && /^https?:\/\//i.test(internalUrl)) {
            const sr = await fetch(internalUrl, {
              signal: ctrl.signal,
              headers: {
                'User-Agent': 'Mozilla/5.0',
                Origin: 'https://wideiptv.top',
                Referer: 'https://wideiptv.top/'
              }
            });
            ok = sr.ok;
          }
        } else {
          ok = html.length > 500;
        }
      } else {
        const html = await res.text();
        ok = html.length > 200;
      }
    }
  } catch {
    ok = false;
  } finally {
    clearTimeout(timer);
  }

  healthCache.set(rawUrl, { checkedAt: now, ok });
  return ok;
}

exports.handler = async (event) => {
  const qs = event.queryStringParameters || {};
  let urls = [];
  if (qs.urls) {
    urls = qs.urls.split(',').map((u) => u.trim()).filter(Boolean);
  } else if (event.body) {
    try {
      const parsed = JSON.parse(event.body);
      if (Array.isArray(parsed.urls)) urls = parsed.urls;
    } catch {}
  }

  urls = urls.slice(0, 15);
  const entries = await Promise.all(urls.map(async (u) => [u, await checkSingleUrl(u)]));
  const results = Object.fromEntries(entries);

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=120'
    },
    body: JSON.stringify({ checkedAt: Date.now(), results })
  };
};
