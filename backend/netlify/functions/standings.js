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

exports.handler = async (event) => {
  const rawPath = (event.queryStringParameters && event.queryStringParameters.path) || 'soccer/por.1';
  const normalized = rawPath && !rawPath.includes('/') ? `soccer/${rawPath}` : rawPath;
  const cleanPath = ALLOWED_STANDINGS_PATHS.has(normalized) ? normalized : 'soccer/por.1';

  try {
    const res = await fetch(`https://site.api.espn.com/apis/v2/sports/${cleanPath}/standings`);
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

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=600'
      },
      body: JSON.stringify(data)
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ error: 'Falha ao obter classificação real: ' + err.message })
    };
  }
};
