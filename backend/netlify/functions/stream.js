const http = require('http');
const https = require('https');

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

const ALLOWED_HOSTS = new Set([
  'streaming-live.rtp.pt',
  'production-fast-sic.content.okast.tv',
  'sic.live.impresa.pt',
  'sicnot.live.impresa.pt',
  'e3be9ac5.wurl.com',
  '6e52fb8b.wurl.com',
  'f7ccf7fc.wurl.com'
]);

function getCustomHeaders(hostname) {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    Accept: '*/*'
  };
  if (hostname.includes('sic') || hostname.includes('okast.tv')) {
    headers.Origin = 'https://opto.sic.pt';
    headers.Referer = 'https://opto.sic.pt/';
  }
  return headers;
}

function requestBuffer(urlStr, redirectsLeft = 4) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const mod = u.protocol === 'https:' ? https : http;
    const opts = {
      headers: getCustomHeaders(u.hostname),
      timeout: 12000
    };
    if (u.protocol === 'https:') {
      opts.agent = u.hostname.endsWith('rtp.pt') ? rtpHttpsAgent : streamHttpsAgent;
    }
    const rq = mod.get(u, opts, (res) => {
      const code = res.statusCode || 502;
      if ([301, 302, 303, 307, 308].includes(code) && res.headers.location && redirectsLeft > 0) {
        res.resume();
        const nextUrl = new URL(res.headers.location, u).toString();
        return requestBuffer(nextUrl, redirectsLeft - 1).then(resolve, reject);
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        resolve({
          status: code,
          ct: String(res.headers['content-type'] || ''),
          finalUrl: u.toString(),
          buf: Buffer.concat(chunks)
        });
      });
    });
    rq.on('timeout', () => rq.destroy(new Error('Upstream timeout')));
    rq.on('error', reject);
  });
}

function rewriteM3u8(text, baseUrl) {
  return text
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/gi, (_, uri) => {
          try {
            const abs = new URL(uri, baseUrl).toString();
            return `URI="/api/stream?url=${encodeURIComponent(abs)}"`;
          } catch {
            return `URI="${uri}"`;
          }
        });
      }
      try {
        const abs = new URL(trimmed, baseUrl).toString();
        return `/api/stream?url=${encodeURIComponent(abs)}`;
      } catch {
        return line;
      }
    })
    .join('\n');
}

exports.handler = async (event) => {
  const rawUrl = event.queryStringParameters && event.queryStringParameters.url;
  if (!rawUrl) {
    return { statusCode: 400, body: 'Missing url parameter' };
  }

  let target;
  try {
    target = new URL(rawUrl);
  } catch {
    return { statusCode: 400, body: 'Invalid url' };
  }

  if (!['http:', 'https:'].includes(target.protocol) || !ALLOWED_HOSTS.has(target.hostname)) {
    return { statusCode: 403, body: 'Host not allowed' };
  }

  try {
    const { status, ct, finalUrl, buf } = await requestBuffer(target.toString());
    if (status < 200 || status >= 300) {
      return {
        statusCode: status,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: `Upstream HTTP ${status}`
      };
    }

    const isPlaylist =
      target.pathname.toLowerCase().includes('.m3u8') ||
      ct.includes('mpegurl') ||
      ct.includes('x-mpegurl');

    if (isPlaylist) {
      const rewritten = rewriteM3u8(buf.toString('utf8'), finalUrl);
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-cache'
        },
        body: rewritten
      };
    }

    return {
      statusCode: 200,
      headers: {
        'Content-Type': ct || 'video/mp2t',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=30'
      },
      body: buf.toString('base64'),
      isBase64Encoded: true
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: `Proxy error: ${err.message}`
    };
  }
};
