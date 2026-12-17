const ALLOWED_PATHS = new Set([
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

exports.handler = async (event) => {
  const rawPath = (event.queryStringParameters && event.queryStringParameters.path) || 'soccer/por.1';
  const normalized = rawPath && !rawPath.includes('/') ? `soccer/${rawPath}` : rawPath;
  const cleanPath = ALLOWED_PATHS.has(normalized) ? normalized : 'soccer/por.1';

  try {
    const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${cleanPath}/scoreboard`);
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
        state: st.state || 'pre',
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

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=60'
      },
      body: JSON.stringify({
        path: cleanPath,
        leagueName: json.leagues?.[0]?.name || cleanPath,
        events
      })
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ error: 'Falha ao obter resultados: ' + err.message })
    };
  }
};
