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

const ESPN_HEADERS = {
  'User-Agent': 'Mozilla/5.0',
  Accept: 'application/json'
};

function mapScoreboardEvents(json, cleanPath) {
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
  return { path: cleanPath, leagueName, leagueLogo, events };
}

function mapMatchSummary(json, cleanPath, eventId) {
  const comp = json.header?.competitions?.[0] || {};
  const competitors = comp.competitors || [];
  const home = competitors.find((c) => c.homeAway === 'home') || competitors[0] || {};
  const away = competitors.find((c) => c.homeAway === 'away') || competitors[1] || {};
  const st = comp.status?.type || {};

  const keyEvents = (json.keyEvents || []).map((k) => ({
    clock: k.clock?.displayValue || '',
    type: k.type?.text || k.type?.type || '',
    text: k.text || k.shortText || '',
    teamId: k.team?.id || '',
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
    id: eventId,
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
}

function mapScheduleEvent(ev, cleanPath, teamId) {
  const comp = ev.competitions?.[0] || {};
  const competitors = comp.competitors || [];
  const home = competitors.find((c) => c.homeAway === 'home') || competitors[0] || {};
  const away = competitors.find((c) => c.homeAway === 'away') || competitors[1] || {};
  const st = comp.status?.type || {};
  const me = competitors.find((c) => String(c.team?.id) === String(teamId)) || {};
  const opp = competitors.find((c) => String(c.team?.id) !== String(teamId)) || {};
  let outcome = '';
  if (st.state === 'post') {
    if (me.winner) outcome = 'W';
    else if (opp.winner) outcome = 'L';
    else outcome = 'D';
  }
  return {
    id: ev.id,
    path: cleanPath,
    date: ev.date || comp.date || '',
    leagueName: comp.league?.name || ev.season?.displayName || cleanPath,
    state: st.state || 'pre',
    detail: st.shortDetail || st.description || '',
    outcome,
    home: {
      id: home.team?.id || '',
      name: home.team?.shortDisplayName || home.team?.displayName || '-',
      logo: home.team?.logo || home.team?.logos?.[0]?.href || '',
      score: home.score?.displayValue ?? home.score ?? '',
      winner: Boolean(home.winner)
    },
    away: {
      id: away.team?.id || '',
      name: away.team?.shortDisplayName || away.team?.displayName || '-',
      logo: away.team?.logo || away.team?.logos?.[0]?.href || '',
      score: away.score?.displayValue ?? away.score ?? '',
      winner: Boolean(away.winner)
    }
  };
}

async function fetchTeamPageData(cleanPath, teamId) {
  const base = `https://site.web.api.espn.com/apis/site/v2/sports/${cleanPath}/teams/${teamId}`;
  const [infoRes, pastRes, futRes, rosRes] = await Promise.all([
    fetch(base, { headers: ESPN_HEADERS }),
    fetch(`${base}/schedule`, { headers: ESPN_HEADERS }),
    fetch(`${base}/schedule?fixture=true`, { headers: ESPN_HEADERS }),
    fetch(`${base}/roster`, { headers: ESPN_HEADERS })
  ]);
  if (!infoRes.ok) throw new Error(`Team HTTP ${infoRes.status}`);
  const [infoJson, pastJson, futJson, rosJson] = await Promise.all([
    infoRes.json(),
    pastRes.ok ? pastRes.json() : Promise.resolve({ events: [] }),
    futRes.ok ? futRes.json() : Promise.resolve({ events: [] }),
    rosRes.ok ? rosRes.json() : Promise.resolve({ athletes: [] })
  ]);

  const t = infoJson.team || {};
  const results = (pastJson.events || [])
    .map((ev) => mapScheduleEvent(ev, cleanPath, teamId))
    .reverse();
  const upcoming = (futJson.events || []).map((ev) => mapScheduleEvent(ev, cleanPath, teamId));

  let rawAthletes = rosJson.athletes || [];
  if (rawAthletes.length && Array.isArray(rawAthletes[0]?.items)) {
    rawAthletes = rawAthletes.flatMap((g) => g.items || []);
  }
  const roster = rawAthletes.map((a) => ({
    name: a.displayName || a.fullName || '-',
    jersey: a.jersey || '-',
    position: a.position?.displayName || a.position?.abbreviation || 'Outro',
    posAbbr: a.position?.abbreviation || '-',
    age: a.age || '',
    country: a.citizenship || a.flag?.alt || ''
  }));

  return {
    id: t.id || teamId,
    path: cleanPath,
    name: t.displayName || t.name || '-',
    shortName: t.shortDisplayName || t.abbreviation || '',
    logo: t.logos?.[0]?.href || '',
    color: t.color ? `#${t.color}` : '#0284c7',
    record: t.record?.items?.[0]?.summary || '',
    standingSummary: t.standingSummary || '',
    leagueName: t.defaultLeague?.name || cleanPath,
    upcoming,
    results,
    roster
  };
}

exports.handler = async (event) => {
  const qs = event.queryStringParameters || {};
  const rawPath = qs.path || 'soccer/por.1';
  const normalized = rawPath && !rawPath.includes('/') ? `soccer/${rawPath}` : rawPath;
  const cleanPath = ALLOWED_PATHS.has(normalized) ? normalized : 'soccer/por.1';
  const eventId = (qs.event || '').replace(/[^0-9]/g, '');
  const teamId = (qs.team || '').replace(/[^0-9]/g, '');
  const dates = (qs.dates || '').replace(/[^0-9]/g, '');

  try {
    if (teamId) {
      const teamData = await fetchTeamPageData(cleanPath, teamId);
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=180'
        },
        body: JSON.stringify(teamData)
      };
    }

    if (eventId) {
      const res = await fetch(`https://site.web.api.espn.com/apis/site/v2/sports/${cleanPath}/summary?event=${eventId}`, {
        headers: ESPN_HEADERS
      });
      if (!res.ok) throw new Error(`Summary HTTP ${res.status}`);
      const json = await res.json();
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=30'
        },
        body: JSON.stringify(mapMatchSummary(json, cleanPath, eventId))
      };
    }

    const dateQuery = dates.length === 8 ? `?dates=${dates}` : '';
    const res = await fetch(`https://site.web.api.espn.com/apis/site/v2/sports/${cleanPath}/scoreboard${dateQuery}`, {
      headers: ESPN_HEADERS
    });
    if (!res.ok) throw new Error(`Scores HTTP ${res.status}`);
    const json = await res.json();

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=30'
      },
      body: JSON.stringify(mapScoreboardEvents(json, cleanPath))
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ error: 'Falha ao obter resultados: ' + err.message })
    };
  }
};
