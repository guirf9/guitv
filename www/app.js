(() => {
  const state = {
    view: 'home',
    guideCategory: 'all',
    channelId: CHANNELS[0].id,
    optionIndex: 0,
    search: '',
    hls: null,
    epg: null,
    epgLoading: true,
    epgError: null
  };

  const video = document.getElementById('videoPlayer');
  const iframePlayer = document.getElementById('iframePlayer');
  const playerOverlay = document.getElementById('playerOverlay');
  const overlayMessage = document.getElementById('overlayMessage');
  const playerTitle = document.getElementById('playerTitle');
  const playerSubtitle = document.getElementById('playerSubtitle');
  const openExternalBtn = document.getElementById('openExternalBtn');
  const optionsList = document.getElementById('optionsList');
  const channelsList = document.getElementById('channelsList');
  const channelCountPill = document.getElementById('channelCountPill');
  const searchInput = document.getElementById('searchInput');
  const theaterBtn = document.getElementById('theaterBtn');
  const pipBtn = document.getElementById('pipBtn');
  const installAppBtn = document.getElementById('installAppBtn');
  const toastEl = document.getElementById('toast');
  const toggleStandingsBtn = document.getElementById('toggleStandingsBtn');
  const closeStandingsBtn = document.getElementById('closeStandingsBtn');
  const standingsDrawer = document.getElementById('standingsDrawer');
  const standingsTitle = document.getElementById('standingsTitle');
  const standingsDetectedBadge = document.getElementById('standingsDetectedBadge');
  const leagueSelect = document.getElementById('leagueSelect');
  const standingsBody = document.getElementById('standingsBody');

  const homeView = document.getElementById('home-view');
  const playerView = document.getElementById('player-view');
  const guideView = document.getElementById('guide-view');
  const guideGrid = document.getElementById('guideGrid');
  const homeLiveGrid = document.getElementById('homeLiveGrid');
  const homeQuickChannels = document.getElementById('homeQuickChannels');
  const brandLogo = document.getElementById('brandLogo');
  const homeGoPlayerBtn = document.getElementById('homeGoPlayerBtn');
  const homeGoGuideBtn = document.getElementById('homeGoGuideBtn');
  const homeSeeAllGuideBtn = document.getElementById('homeSeeAllGuideBtn');
  const mainTabs = document.querySelectorAll('.main-tab');
  const guideFilters = document.querySelectorAll('#guideFilters .filter-pill');

  function getChannel(id) {
    return CHANNELS.find((c) => c.id === id) || CHANNELS[0];
  }

  function formatTime(ms) {
    return new Date(ms).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
  }

  function getChannelGuide(channel) {
    const programs = (state.epg && channel.epgId && state.epg[channel.epgId]) || [];
    if (!programs.length) {
      return { current: null, progress: 0, upcoming: [] };
    }

    const nowMs = Date.now();
    const currentIdx = programs.findIndex((p) => nowMs >= p.startMs && nowMs < p.stopMs);
    if (currentIdx === -1) {
      const nextIdx = programs.findIndex((p) => p.startMs > nowMs);
      const upcoming = nextIdx !== -1 ? programs.slice(nextIdx, nextIdx + 2) : [];
      return { current: null, progress: 0, upcoming };
    }

    const current = programs[currentIdx];
    const duration = Math.max(1, current.stopMs - current.startMs);
    const progress = Math.min(100, Math.max(0, Math.round(((nowMs - current.startMs) / duration) * 100)));
    const upcoming = programs.slice(currentIdx + 1, currentIdx + 3);
    return { current, progress, upcoming };
  }

  let epgPromise = null;

  async function loadRealEpg() {
    state.epgLoading = true;
    state.epgError = null;
    if (state.view === 'guide') renderGuide();

    epgPromise = (async () => {
      try {
        let data = null;
        try {
          const res = await fetch('/api/epg');
          const contentType = res.headers.get('content-type') || '';
          if (res.ok && contentType.includes('application/json')) {
            data = await res.json();
          }
        } catch {}

        if (!data) {
          const snapRes = await fetch('./epg_snapshot.json');
          if (!snapRes.ok) throw new Error('Programação indisponível.');
          const snap = await snapRes.json();
          data = { channels: snap.data || snap.channels || {} };
        }

        state.epg = data.channels || {};
        state.epgLoading = false;
        updatePlayerSubtitle();
        renderHome();
        if (state.view === 'guide') renderGuide();
        if (!standingsDrawer.classList.contains('hidden')) {
          const ch = getChannel(state.channelId);
          if (ch.category === 'sports') {
            const { path, programTitle } = detectLeagueFromChannel(ch);
            loadStandings(path, programTitle);
          }
        }
      } catch (err) {
        state.epgLoading = false;
        state.epgError = err.message;
        if (state.view === 'guide') renderGuide();
      }
    })();

    return epgPromise;
  }

  function switchView(view) {
    state.view = view;
    mainTabs.forEach((tab) => {
      const active = tab.dataset.view === view;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    homeView.classList.toggle('hidden', view !== 'home');
    playerView.classList.toggle('hidden', view !== 'player');
    guideView.classList.toggle('hidden', view !== 'guide');
    if (view === 'home') renderHome();
    if (view === 'guide') renderGuide();
  }

  function renderHome() {
    homeQuickChannels.innerHTML = CHANNELS.map(
      (ch) => `<button class="quick-chip" data-ch="${ch.id}">${ch.name}</button>`
    ).join('');

    homeQuickChannels.querySelectorAll('[data-ch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openChannelInPlayer(btn.dataset.ch);
        switchView('player');
      });
    });

    const featuredIds = ['sport-tv', 'sport-tv-2', 'sport-tv-3', 'dazn2'];
    const featured = featuredIds.map((id) => getChannel(id));

    homeLiveGrid.innerHTML = featured
      .map((ch) => {
        const { current, progress } = getChannelGuide(ch);
        const title = current ? current.title : 'Emissão em direto';
        const time = current ? `${formatTime(current.startMs)} – ${formatTime(current.stopMs)}` : 'Ao vivo';
        return `
        <button class="program-now-btn" data-home-ch="${ch.id}">
          <div class="program-now-top">
            <span class="live-tag"><span class="dot"></span> ${ch.name}</span>
            <span class="program-time">${time}</span>
          </div>
          <div class="program-title">${title}</div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${progress}%"></div>
          </div>
        </button>`;
      })
      .join('');

    homeLiveGrid.querySelectorAll('[data-home-ch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openChannelInPlayer(btn.dataset.homeCh);
        switchView('player');
      });
    });
  }

  function setOverlay(visible, msg = '') {
    overlayMessage.textContent = msg;
    playerOverlay.classList.toggle('hidden', !visible);
  }

  function loadOption(option) {
    if (!option) return;

    if (state.hls) {
      state.hls.destroy();
      state.hls = null;
    }

    openExternalBtn.href = option.url;

    if (option.type === 'iframe') {
      video.pause();
      video.removeAttribute('src');
      video.load();
      video.classList.add('hidden');

      setOverlay(false);
      iframePlayer.src = option.url;
      iframePlayer.classList.remove('hidden');
      return;
    }

    iframePlayer.src = 'about:blank';
    iframePlayer.classList.add('hidden');
    video.classList.remove('hidden');
    setOverlay(true, 'A ligar ao stream...');

    if (window.Hls && window.Hls.isSupported()) {
      const hls = new window.Hls({ enableWorker: true, lowLatencyMode: true });
      state.hls = hls;
      hls.loadSource(option.url);
      hls.attachMedia(video);
      hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        setOverlay(false);
        video.play().catch(() => { });
      });
      hls.on(window.Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          setOverlay(true, 'Erro ao carregar este stream. Tenta outra opção.');
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = option.url;
      video.onloadedmetadata = () => {
        setOverlay(false);
        video.play().catch(() => { });
      };
    } else {
      setOverlay(true, 'Navegador sem suporte HLS.');
    }
  }

  function renderOptions(channel) {
    optionsList.innerHTML = '<span class="bar-label">Opções:</span>';
    channel.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = `option-btn ${idx === state.optionIndex ? 'active' : ''}`;
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        state.optionIndex = idx;
        updatePlayer();
      });
      optionsList.appendChild(btn);
    });
  }

  function renderChannels() {
    const q = state.search.trim().toLowerCase();
    const filtered = CHANNELS.filter(
      (ch) => !q || ch.name.toLowerCase().includes(q) || ch.short.toLowerCase().includes(q)
    );

    channelCountPill.textContent = `${filtered.length} ${filtered.length === 1 ? 'canal' : 'canais'}`;

    if (!filtered.length) {
      channelsList.innerHTML = '<div class="empty-state">Nenhum canal encontrado.</div>';
      return;
    }

    channelsList.innerHTML = filtered
      .map(
        (ch) => `
      <button class="channel-item ${ch.id === state.channelId ? 'active' : ''}" data-id="${ch.id}">
        <span class="channel-item-left">
          <span class="channel-badge" style="background:${ch.color}">${ch.short}</span>
          <span class="channel-name">${ch.name}</span>
        </span>
        <span class="channel-options-count">${ch.options.length} ${ch.options.length === 1 ? 'opção' : 'opções'}</span>
      </button>
    `
      )
      .join('');

    channelsList.querySelectorAll('.channel-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        openChannelInPlayer(btn.dataset.id);
      });
    });
  }

  function renderGuide() {
    if (state.epgLoading) {
      guideGrid.innerHTML = '<div class="empty-state">A carregar programação real da TV Portuguesa...</div>';
      return;
    }
    if (state.epgError) {
      guideGrid.innerHTML = `<div class="empty-state">Erro ao obter programação real (${state.epgError}).</div>`;
      return;
    }

    const q = state.search.trim().toLowerCase();
    const filtered = CHANNELS.filter((ch) => {
      if (state.guideCategory !== 'all' && ch.category !== state.guideCategory) return false;
      if (q) {
        const { current } = getChannelGuide(ch);
        const hay = `${ch.name} ${ch.short} ${current ? current.title : ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      guideGrid.innerHTML = '<div class="empty-state">Nenhum programa ou canal encontrado.</div>';
      return;
    }

    guideGrid.innerHTML = filtered
      .map((ch) => {
        const { current, progress, upcoming } = getChannelGuide(ch);
        const nowTitle = current ? current.title : 'Sem informação de programação neste momento';
        const nowTime = current ? `${formatTime(current.startMs)} – ${formatTime(current.stopMs)}` : 'Em direto';
        const nowSub = current && current.subtitle ? current.subtitle : '';

        return `
        <article class="guide-card">
          <div class="guide-card-head">
            <div class="guide-channel-info">
              <span class="channel-badge" style="background:${ch.color}">${ch.short}</span>
              <span class="guide-channel-name">${ch.name}</span>
            </div>
            <span class="channel-options-count">${ch.options.length} ${ch.options.length === 1 ? 'opção' : 'opções'}</span>
          </div>

          <button class="program-now-btn" data-channel="${ch.id}" title="Clica para ver ${ch.name}">
            <div class="program-now-top">
              <span class="live-tag"><span class="dot"></span> A DAR AGORA · Ver Canal →</span>
              <span class="program-time">${nowTime}</span>
            </div>
            <div class="program-title">${nowTitle}</div>
            ${nowSub ? `<div class="program-next-name" style="font-size:0.76rem;color:var(--text-secondary)">${nowSub}</div>` : ''}
            <div class="progress-track">
              <div class="progress-fill" style="width:${progress}%"></div>
            </div>
          </button>

          ${upcoming.length
            ? `<div class="program-next-list">
                  ${upcoming
              .map(
                (u) => `
                    <div class="program-next-item">
                      <span class="program-next-time">${formatTime(u.startMs)}</span>
                      <span class="program-next-name">${u.title}</span>
                    </div>`
              )
              .join('')}
                </div>`
            : ''
          }
        </article>
      `;
      })
      .join('');

    guideGrid.querySelectorAll('.program-now-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        openChannelInPlayer(btn.dataset.channel);
        switchView('player');
      });
    });
  }

  function openChannelInPlayer(channelId) {
    state.channelId = channelId;
    state.optionIndex = 0;
    updatePlayer();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updatePlayerSubtitle() {
    const channel = getChannel(state.channelId);
    const option = channel.options[state.optionIndex] || channel.options[0];
    const { current } = getChannelGuide(channel);
    playerSubtitle.textContent = current
      ? `${option ? option.label : ''} · ${current.title} (${formatTime(current.startMs)}–${formatTime(current.stopMs)})`
      : option
        ? option.label
        : '';
  }

  function detectLeagueFromChannel(channel) {
    const { current } = getChannelGuide(channel);
    if (!current) return { path: null, programTitle: '' };

    const text = `${current.title || ''} ${current.subtitle || ''} ${current.category || ''}`.toLowerCase();

    if (/wnba/.test(text)) return { path: 'basketball/wnba', programTitle: current.title };
    if (/\bnba\b|lakers|celtics|warriors|bucks|nuggets|knicks|heat|timberwolves|cavaliers|spurs/.test(text)) {
      return { path: 'basketball/nba', programTitle: current.title };
    }
    if (/\bnfl\b|futebol americano|super bowl|chiefs|eagles|49ers|cowboys|patriots/.test(text)) {
      return { path: 'football/nfl', programTitle: current.title };
    }
    if (/\bnhl\b|h[óo]quei no gelo|stanley cup/.test(text)) {
      return { path: 'hockey/nhl', programTitle: current.title };
    }
    if (/\bmlb\b|basebol|baseball|yankees|dodgers/.test(text)) {
      return { path: 'baseball/mlb', programTitle: current.title };
    }
    if (/f[óo]rmula 1|\bf1\b|grand prix|grande pr[ée]mio/.test(text)) {
      return { path: 'racing/f1', programTitle: current.title };
    }
    if (/champions|\bucl\b|liga dos campe[õo]es/.test(text)) {
      return { path: 'soccer/uefa.champions', programTitle: current.title };
    }
    if (/liga europa|europa league/.test(text)) {
      return { path: 'soccer/uefa.europa', programTitle: current.title };
    }
    if (/premier league|efl|championship|fa cup|carabao|arsenal|liverpool|manchester|chelsea|tottenham|newcastle|bournemouth/.test(text)) {
      return { path: 'soccer/eng.1', programTitle: current.title };
    }
    if (/la liga|copa del rey|real madrid|barcelona|atl[eé]tico|sevilla|valencia|betis/.test(text)) {
      return { path: 'soccer/esp.1', programTitle: current.title };
    }
    if (/serie a|coppa italia|\binter\b|milan|juventus|napoli|roma|lazio/.test(text)) {
      return { path: 'soccer/ita.1', programTitle: current.title };
    }
    if (/bundesliga|bayern|dortmund|leverkusen|leipzig/.test(text)) {
      return { path: 'soccer/ger.1', programTitle: current.title };
    }
    if (/ligue 1|paris|\bpsg\b|marselha|marseille|lyon|monaco|lille/.test(text)) {
      return { path: 'soccer/fra.1', programTitle: current.title };
    }
    if (/eredivisie|ajax|psv|feyenoord/.test(text)) {
      return { path: 'soccer/ned.1', programTitle: current.title };
    }
    if (/galatasaray|fenerbah|besiktas|turca/.test(text)) {
      return { path: 'soccer/tur.1', programTitle: current.title };
    }
    if (/brasileir|flamengo|palmeiras|botafogo/.test(text)) {
      return { path: 'soccer/bra.1', programTitle: current.title };
    }
    if (/liga portugal|betclic|ta[çc]a de portugal|benfica|sporting|porto|braga|guimar[aã]es|famalic[aã]o/.test(text)) {
      return { path: 'soccer/por.1', programTitle: current.title };
    }

    return { path: null, programTitle: current.title };
  }

  async function loadStandings(rawPath, programTitle = '') {
    if (!rawPath) {
      standingsTitle.textContent = 'Classificação';
      standingsDetectedBadge.textContent = 'Sem liga detetada';
      standingsBody.innerHTML = `<div class="empty-state">O programa atual (${programTitle || 'sem informação'}) não tem classificação associada. Podes escolher uma competição manualmente no seletor acima.</div>`;
      return;
    }

    const sportPath = rawPath.includes('/') ? rawPath : `soccer/${rawPath}`;
    leagueSelect.value = sportPath;
    standingsDetectedBadge.textContent = programTitle ? `A dar agora: ${programTitle}` : 'Seleção manual';
    standingsBody.innerHTML = '<div class="empty-state">A carregar classificação real...</div>';

    try {
      let data = null;
      try {
        const res = await fetch(`/api/standings?path=${encodeURIComponent(sportPath)}`);
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          data = await res.json();
        }
      } catch {}

      if (!data) {
        const espnRes = await fetch(`https://site.api.espn.com/apis/v2/sports/${sportPath}/standings`);
        if (!espnRes.ok) throw new Error(`Standings HTTP ${espnRes.status}`);
        const json = await espnRes.json();
        const isSoccer = sportPath.startsWith('soccer/');
        const isRacing = sportPath.startsWith('racing/');
        const getStat = (stats, names) => {
          for (const n of names) {
            const s = (stats || []).find((x) => x.name === n);
            if (s) return s.displayValue ?? s.value ?? '-';
          }
          return '-';
        };
        const mapEntries = (entries) => {
          const rows = (entries || []).map((entry, idx) => {
            const stats = entry.stats || [];
            return {
              pos: Number(getStat(stats, ['rank', 'playoffSeed'])) || idx + 1,
              name: entry.team?.displayName || entry.athlete?.displayName || entry.team?.name || '-',
              logo: entry.team?.logos?.[0]?.href || entry.athlete?.flag?.href || '',
              played: isSoccer ? getStat(stats, ['gamesPlayed']) : isRacing ? getStat(stats, ['starts', 'wins']) : getStat(stats, ['gamesPlayed', 'wins']),
              wins: getStat(stats, ['wins']),
              draws: isSoccer ? getStat(stats, ['ties']) : '-',
              losses: getStat(stats, ['losses']),
              gd: isSoccer ? getStat(stats, ['pointDifferential']) : getStat(stats, ['differential', 'winPercent']),
              pts: isSoccer ? getStat(stats, ['points']) : isRacing ? getStat(stats, ['championshipPts', 'points']) : getStat(stats, ['winPercent', 'points'])
            };
          });
          rows.sort((a, b) => a.pos - b.pos);
          return rows;
        };

        const groups = [];
        if (Array.isArray(json.children) && json.children.length) {
          for (const child of json.children) {
            const entries = child.standings?.entries || [];
            if (entries.length) groups.push({ groupName: child.name || child.shortName || '', rows: mapEntries(entries) });
          }
        } else if (json.standings?.entries?.length) {
          groups.push({ groupName: '', rows: mapEntries(json.standings.entries) });
        }
        data = { path: sportPath, leagueName: json.name || (sportPath === 'racing/f1' ? 'Fórmula 1' : sportPath), groups };
      }

      standingsTitle.textContent = data.leagueName || 'Classificação';
      if (!data.groups || !data.groups.length) {
        standingsBody.innerHTML = '<div class="empty-state">Sem dados de classificação disponíveis.</div>';
        return;
      }

      const isSoccer = sportPath.startsWith('soccer/');
      const isRacing = sportPath.startsWith('racing/');
      const lastCol = isSoccer || isRacing ? 'Pts' : '%V';

      standingsBody.innerHTML = data.groups
        .map(
          (g) => `
        ${g.groupName ? `<div class="standings-group-title">${g.groupName}</div>` : ''}
        <div class="standings-table-wrap">
          <table class="standings-table">
            <thead>
              <tr>
                <th>#</th>
                <th>${isRacing ? 'Piloto / Equipa' : 'Equipa'}</th>
                <th>J</th>
                <th>V</th>
                ${isSoccer ? '<th>E</th>' : ''}
                <th>D</th>
                <th>Dif</th>
                <th>${lastCol}</th>
              </tr>
            </thead>
            <tbody>
              ${g.rows
                .map(
                  (r) => `
                <tr>
                  <td><strong>${r.pos}</strong></td>
                  <td>
                    <div class="standings-club">
                      ${r.logo ? `<img src="${r.logo}" alt="" loading="lazy" />` : ''}
                      <span>${r.name}</span>
                    </div>
                  </td>
                  <td>${r.played}</td>
                  <td>${r.wins}</td>
                  ${isSoccer ? `<td>${r.draws}</td>` : ''}
                  <td>${r.losses}</td>
                  <td>${r.gd}</td>
                  <td><strong>${r.pts}</strong></td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>`
        )
        .join('');
    } catch (err) {
      standingsBody.innerHTML = `<div class="empty-state">${err.message}</div>`;
    }
  }

  function updatePlayer() {
    const channel = getChannel(state.channelId);
    const option = channel.options[state.optionIndex] || channel.options[0];
    playerTitle.textContent = channel.name;
    updatePlayerSubtitle();
    renderOptions(channel);
    renderChannels();
    loadOption(option);

    const isSports = channel.category === 'sports';
    toggleStandingsBtn.classList.toggle('hidden', !isSports);
    if (!isSports) {
      standingsDrawer.classList.add('hidden');
      toggleStandingsBtn.classList.remove('active');
    } else if (!standingsDrawer.classList.contains('hidden')) {
      const { path, programTitle } = detectLeagueFromChannel(channel);
      loadStandings(path, programTitle);
    }
  }

  toggleStandingsBtn.addEventListener('click', async () => {
    const willOpen = standingsDrawer.classList.contains('hidden');
    standingsDrawer.classList.toggle('hidden', !willOpen);
    toggleStandingsBtn.classList.toggle('active', willOpen);
    if (willOpen) {
      if (state.epgLoading && epgPromise) {
        standingsBody.innerHTML = '<div class="empty-state">A detetar competição do programa atual...</div>';
        await epgPromise;
      }
      const channel = getChannel(state.channelId);
      const { path, programTitle } = detectLeagueFromChannel(channel);
      loadStandings(path, programTitle);
    }
  });

  closeStandingsBtn.addEventListener('click', () => {
    standingsDrawer.classList.add('hidden');
    toggleStandingsBtn.classList.remove('active');
  });

  leagueSelect.addEventListener('change', () => {
    loadStandings(leagueSelect.value, '');
  });

  mainTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchView(tab.dataset.view));
  });

  guideFilters.forEach((pill) => {
    pill.addEventListener('click', () => {
      guideFilters.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      state.guideCategory = pill.dataset.cat;
      renderGuide();
    });
  });

  searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    renderChannels();
    if (state.view === 'guide') renderGuide();
  });

  theaterBtn.addEventListener('click', () => {
    playerView.classList.toggle('theater-mode');
    theaterBtn.classList.toggle('active');
  });

  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 3200);
  }

  if (pipBtn) {
    pipBtn.addEventListener('click', async () => {
      if (!iframePlayer.classList.contains('hidden')) {
        showToast('Picture-in-Picture funciona nos streams diretos (.m3u8), ex: Porto Canal ou TVI.');
        return;
      }
      try {
        if (video.webkitSupportsPresentationMode && typeof video.webkitSetPresentationMode === 'function') {
          const mode = video.webkitPresentationMode === 'picture-in-picture' ? 'inline' : 'picture-in-picture';
          video.webkitSetPresentationMode(mode);
        } else if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else if (document.pictureInPictureEnabled) {
          await video.requestPictureInPicture();
        } else {
          showToast('Picture-in-Picture não suportado neste navegador.');
        }
      } catch {
        showToast('Inicia a reprodução do vídeo antes de ativar o Picture-in-Picture.');
      }
    });
  }

  if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  let deferredInstallPrompt = null;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

  if (installAppBtn && !isStandalone) {
    if (isIos && /^https?:$/.test(window.location.protocol)) {
      installAppBtn.classList.remove('hidden');
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      installAppBtn.classList.remove('hidden');
    });

    installAppBtn.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          installAppBtn.classList.add('hidden');
        }
        deferredInstallPrompt = null;
      } else if (isIos) {
        showToast('No iPhone: toca em Partilhar (↑) → Adicionar ao Ecrã Principal.');
      }
    });
  }

  brandLogo.addEventListener('click', (e) => {
    e.preventDefault();
    switchView('home');
  });

  homeGoPlayerBtn.addEventListener('click', () => switchView('player'));
  homeGoGuideBtn.addEventListener('click', () => switchView('guide'));
  homeSeeAllGuideBtn.addEventListener('click', () => switchView('guide'));

  document.querySelectorAll('#homeQuickLeagues .league-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchView('player');
      standingsDrawer.classList.remove('hidden');
      toggleStandingsBtn.classList.add('active');
      loadStandings(btn.dataset.league, '');
    });
  });

  const hashId = window.location.hash.replace('#', '');
  if (hashId && CHANNELS.some((c) => c.id === hashId)) {
    state.channelId = hashId;
    state.view = 'player';
  }

  updatePlayer();
  renderHome();
  switchView(state.view);
  loadRealEpg();
})();
