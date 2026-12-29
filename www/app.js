(() => {
  const REMOTE_API_BASE = 'https://guitv.netlify.app';
  const isCapacitorNative =
    Boolean(window.Capacitor && (typeof window.Capacitor.isNativePlatform === 'function' ? window.Capacitor.isNativePlatform() : true)) ||
    window.location.protocol === 'capacitor:' ||
    window.location.protocol === 'file:' ||
    (window.location.hostname === 'localhost' && !window.location.port);
  const API_BASE = isCapacitorNative ? REMOTE_API_BASE : '';
  const apiUrl = (path) => `${API_BASE}${path}`;

  function loadJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  const savedLastChannel = localStorage.getItem('guitv_last_channel');
  const initialChannel = CHANNELS.some((c) => c.id === savedLastChannel) ? savedLastChannel : CHANNELS[0].id;

  const state = {
    view: 'home',
    guideCategory: 'all',
    channelId: initialChannel,
    optionIndex: 0,
    search: '',
    hls: null,
    hls2: null,
    multiScreen: false,
    player2ChannelId: CHANNELS[1] ? CHANNELS[1].id : CHANNELS[0].id,
    favorites: loadJsonStorage('guitv_favorites', []),
    reminders: loadJsonStorage('guitv_reminders', []),
    favMatches: loadJsonStorage('guitv_fav_matches', []),
    favTeams: loadJsonStorage('guitv_fav_teams', []),
    profile: loadJsonStorage('guitv_profile', { name: 'O Meu Perfil', bio: '', avatar: '👤', avatarUrl: '', defaultLeague: 'all' }),
    editingProfile: false,
    authUser: localStorage.getItem('guitv_auth_user') || '',
    authToken: localStorage.getItem('guitv_auth_token') || '',
    authMode: 'login',
    alertsEnabled: loadJsonStorage('guitv_score_alerts', false),
    lastFavSnapshot: new Map(),
    lastKeyEventCount: new Map(),
    optionHealth: new Map(),
    lastHealthCheckAt: new Map(),
    showOfflineOptions: false,
    teamReturnView: 'scores',
    activeTeam: null,
    activeTeamTab: 'upcoming',
    scoresStatus: 'all',
    scoresDate: new Date().toISOString().slice(0, 10),
    scoresSearch: '',
    scoresEvents: [],
    teamsDirectory: [],
    teamsDirectoryLoaded: false,
    scoresTimer: null,
    activeMatch: null,
    epg: null,
    epgLoading: true,
    epgError: null
  };

  const video = document.getElementById('videoPlayer');
  let iframePlayer = document.getElementById('iframePlayer');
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
  const multiScreenBtn = document.getElementById('multiScreenBtn');
  const antiPopupBtn = document.getElementById('antiPopupBtn');
  const playersStage = document.getElementById('playersStage');
  const player2Box = document.getElementById('player2Box');
  const player2ChannelSelect = document.getElementById('player2ChannelSelect');
  const video2 = document.getElementById('videoPlayer2');
  const iframePlayer2 = document.getElementById('iframePlayer2');
  const prevChannelBtn = document.getElementById('prevChannelBtn');
  const nextChannelBtn = document.getElementById('nextChannelBtn');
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
  const scoresView = document.getElementById('scores-view');
  const moviesView = document.getElementById('movies-view');
  const zappingBar = document.getElementById('zappingBar');
  const scoresAlertsBtn = document.getElementById('scoresAlertsBtn');
  const scoresLeagueSelect = document.getElementById('scoresLeagueSelect');
  const refreshScoresBtn = document.getElementById('refreshScoresBtn');
  const scoresGrid = document.getElementById('scoresGrid');
  const scoresMetaBar = document.getElementById('scoresMetaBar');
  const scoresStatusTabs = document.getElementById('scoresStatusTabs');
  const liveCountBadge = document.getElementById('liveCountBadge');
  const scoresDateInput = document.getElementById('scoresDateInput');
  const scoresPrevDayBtn = document.getElementById('scoresPrevDayBtn');
  const scoresTodayBtn = document.getElementById('scoresTodayBtn');
  const scoresNextDayBtn = document.getElementById('scoresNextDayBtn');
  const scoresSearchInput = document.getElementById('scoresSearchInput');
  const matchModal = document.getElementById('matchModal');
  const closeMatchModalBtn = document.getElementById('closeMatchModalBtn');
  const matchModalLeague = document.getElementById('matchModalLeague');
  const matchModalScoreboard = document.getElementById('matchModalScoreboard');
  const matchModalTabs = document.getElementById('matchModalTabs');
  const matchModalBody = document.getElementById('matchModalBody');
  const teamView = document.getElementById('team-view');
  const teamBackBtn = document.getElementById('teamBackBtn');
  const teamHeroCard = document.getElementById('teamHeroCard');
  const teamTabs = document.getElementById('teamTabs');
  const teamBody = document.getElementById('teamBody');
  const profileBtn = document.getElementById('profileBtn');
  const profileView = document.getElementById('profileView') || document.getElementById('profile-view');
  const profileHero = document.getElementById('profileHero');
  const profileGrid = document.getElementById('profileGrid');
  const guideGrid = document.getElementById('guideGrid');
  const homeFavoritesSection = document.getElementById('homeFavoritesSection');
  const homeFavoritesGrid = document.getElementById('homeFavoritesGrid');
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
          const res = await fetch(apiUrl('/api/epg'));
          const contentType = res.headers.get('content-type') || '';
          if (res.ok && contentType.includes('application/json')) {
            data = await res.json();
          }
        } catch {}

        if (!data) {
          const snapRes = await fetch('./epg_snapshot.json');
          if (!snapRes.ok) throw new Error('Endpoint /api/epg indisponível neste servidor.');
          const snap = await snapRes.json();
          data = { channels: snap.data || snap.channels || {} };
        }

        state.epg = data.channels || {};
        state.epgLoading = false;
        updatePlayerSubtitle();
        renderHome();
        renderChannels();
        renderZappingBar();
        if (state.view === 'guide') renderGuide();
        if (state.view === 'scores' && state.scoresEvents.length) renderScoresList();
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
    scoresView.classList.toggle('hidden', view !== 'scores');
    if (moviesView) moviesView.classList.toggle('hidden', view !== 'movies');
    if (teamView) teamView.classList.toggle('hidden', view !== 'team');
    if (profileView) profileView.classList.toggle('hidden', view !== 'profile');
    if (profileBtn) profileBtn.classList.toggle('active', view === 'profile');
    if (view === 'home') renderHome();
    if (view === 'guide') renderGuide();
    if (view === 'scores') loadScores(scoresLeagueSelect.value);
    if (view === 'movies') initMoviesView();
    if (view === 'profile') renderProfile();
  }

  function toggleFavorite(channelId) {
    const idx = state.favorites.indexOf(channelId);
    if (idx === -1) {
      state.favorites.push(channelId);
      showToast('Canal adicionado aos favoritos ⭐');
    } else {
      state.favorites.splice(idx, 1);
      showToast('Canal removido dos favoritos');
    }
    localStorage.setItem('guitv_favorites', JSON.stringify(state.favorites));
    syncAccountData();
    renderChannels();
    if (state.view === 'home') renderHome();
  }

  function renderHome() {
    const favChannels = state.favorites.map((id) => CHANNELS.find((c) => c.id === id)).filter(Boolean);
    homeFavoritesSection.classList.toggle('hidden', favChannels.length === 0);
    if (favChannels.length) {
      homeFavoritesGrid.innerHTML = favChannels
        .map((ch) => `<button class="quick-chip" data-fav-ch="${ch.id}">⭐ ${ch.name}</button>`)
        .join('');
      homeFavoritesGrid.querySelectorAll('[data-fav-ch]').forEach((btn) => {
        btn.addEventListener('click', () => {
          openChannelInPlayer(btn.dataset.favCh);
          switchView('player');
        });
      });
    }

    const sportsCh = CHANNELS.filter((c) => c.category === 'sports');
    const generalCh = CHANNELS.filter((c) => c.category !== 'sports');
    const chipHtml = (ch) =>
      `<button class="quick-chip" data-ch="${ch.id}"><span class="quick-chip-dot" style="background:${ch.color}"></span>${ch.name}</button>`;

    homeQuickChannels.innerHTML = `
      <div class="home-ch-group">
        <span class="home-ch-label">⚽ Desporto</span>
        <div class="home-ch-row">${sportsCh.map(chipHtml).join('')}</div>
      </div>
      <div class="home-ch-group">
        <span class="home-ch-label">📺 Generalistas &amp; Notícias</span>
        <div class="home-ch-row">${generalCh.map(chipHtml).join('')}</div>
      </div>
    `;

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

  let iframeLoadTimer = null;

  function loadOption(option) {
    if (!option) return;

    if (iframeLoadTimer) {
      clearTimeout(iframeLoadTimer);
      iframeLoadTimer = null;
    }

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

      const freshIframe = iframePlayer.cloneNode(false);
      freshIframe.classList.remove('hidden');
      freshIframe.setAttribute('playsinline', '');
      freshIframe.setAttribute('webkit-playsinline', '');
      freshIframe.setAttribute('loading', 'eager');
      freshIframe.setAttribute('fetchpriority', 'high');
      freshIframe.src = option.url;
      iframePlayer.replaceWith(freshIframe);
      iframePlayer = freshIframe;

      setOverlay(false);
      return;
    }

    iframePlayer.src = 'about:blank';
    iframePlayer.classList.add('hidden');
    video.classList.remove('hidden');
    setOverlay(true, 'A ligar ao stream...');

    const needsProxy =
      /^https?:$/.test(window.location.protocol) &&
      /streaming-live\.rtp\.pt|okast\.tv|live\.impresa\.pt|wurl\.com/i.test(option.url);
    const streamUrl = needsProxy ? apiUrl(`/api/stream?url=${encodeURIComponent(option.url)}`) : option.url;

    const startHlsPlayer = (urlToPlay, allowDirectFallback) => {
      if (state.hls) {
        state.hls.destroy();
        state.hls = null;
      }
      if (window.Hls && window.Hls.isSupported()) {
        const hls = new window.Hls({
          enableWorker: true,
          lowLatencyMode: false,
          startLevel: -1,
          abrEwmaDefaultEstimate: 1200000,
          testBandwidth: false,
          startFragPrefetch: true,
          maxBufferLength: 14,
          liveSyncDurationCount: 2,
          manifestLoadingTimeOut: 6000,
          fragLoadingTimeOut: 8000
        });
        state.hls = hls;
        hls.loadSource(urlToPlay);
        hls.attachMedia(video);
        hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
          setOverlay(false);
          video.play().catch(() => { });
        });
        hls.on(window.Hls.Events.ERROR, (_, data) => {
          if (data.fatal) {
            if (allowDirectFallback && urlToPlay !== option.url) {
              startHlsPlayer(option.url, false);
              return;
            }
            setOverlay(true, 'Erro ao carregar este stream. Tenta outra opção ou "Abrir Nova Aba".');
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = urlToPlay;
        video.load();
        const hideOnReady = () => {
          setOverlay(false);
          video.play().catch(() => { });
        };
        video.onloadedmetadata = hideOnReady;
        video.oncanplay = hideOnReady;
        video.onerror = () => {
          if (allowDirectFallback && urlToPlay !== option.url) {
            startHlsPlayer(option.url, false);
            return;
          }
          setOverlay(true, 'Erro ao carregar este stream. Tenta outra opção ou "Abrir Nova Aba".');
        };
        iframeLoadTimer = setTimeout(() => setOverlay(false), 2200);
      } else {
        setOverlay(true, 'Navegador sem suporte HLS.');
      }
    };

    startHlsPlayer(streamUrl, needsProxy);
  }

  function renderOptions(channel) {
    optionsList.innerHTML = '<span class="bar-label">Opções:</span>';
    const hasOnline = channel.options.some((opt) => state.optionHealth.get(opt.url) === true);
    let hiddenCount = 0;

    channel.options.forEach((opt, idx) => {
      const health = state.optionHealth.get(opt.url);
      const isOffline = health === false;
      if (isOffline && hasOnline && !state.showOfflineOptions && idx !== state.optionIndex) {
        hiddenCount += 1;
        return;
      }
      const btn = document.createElement('button');
      btn.className = `option-btn ${idx === state.optionIndex ? 'active' : ''} ${isOffline ? 'is-offline' : ''}`;
      btn.textContent = isOffline ? `${opt.label} (offline)` : opt.label;
      btn.addEventListener('click', () => {
        state.optionIndex = idx;
        if (scoresLeagueSelect && state.profile?.defaultLeague && Array.from(scoresLeagueSelect.options).some((o) => o.value === state.profile.defaultLeague)) {
    scoresLeagueSelect.value = state.profile.defaultLeague;
  }
  syncProfileNavBtn();
  updatePlayer();
      });
      optionsList.appendChild(btn);
    });

    if (hiddenCount > 0 || state.showOfflineOptions) {
      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'option-btn option-toggle-offline';
      toggleBtn.textContent = state.showOfflineOptions ? 'Ocultar offline' : `+${hiddenCount} offline`;
      toggleBtn.title = 'Mostrar ou ocultar opções detetadas como indisponíveis';
      toggleBtn.addEventListener('click', () => {
        state.showOfflineOptions = !state.showOfflineOptions;
        renderOptions(channel);
      });
      optionsList.appendChild(toggleBtn);
    }
  }

  async function checkChannelHealth(channel, force = false) {
    if (!channel || !channel.options?.length) return;
    if (!/^https?:$/.test(window.location.protocol)) return;
    const now = Date.now();
    const last = state.lastHealthCheckAt.get(channel.id) || 0;
    if (!force && now - last < 4 * 60 * 1000) return;
    state.lastHealthCheckAt.set(channel.id, now);

    try {
      const urls = channel.options.map((o) => o.url).join(',');
      const res = await fetch(apiUrl(`/api/health?urls=${encodeURIComponent(urls)}`));
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) return;
      const data = await res.json();
      const results = data.results || {};
      Object.entries(results).forEach(([u, ok]) => {
        state.optionHealth.set(u, Boolean(ok));
      });

      if (state.channelId !== channel.id) return;
      const currentOpt = channel.options[state.optionIndex];
      const firstOnlineIdx = channel.options.findIndex((o) => state.optionHealth.get(o.url) === true);
      if (currentOpt && state.optionHealth.get(currentOpt.url) === false && firstOnlineIdx !== -1 && firstOnlineIdx !== state.optionIndex) {
        const nextOpt = channel.options[firstOnlineIdx];
        state.optionIndex = firstOnlineIdx;
        showToast(`${currentOpt.label} indisponível — mudado para ${nextOpt.label}.`);
        if (scoresLeagueSelect && state.profile?.defaultLeague && Array.from(scoresLeagueSelect.options).some((o) => o.value === state.profile.defaultLeague)) {
    scoresLeagueSelect.value = state.profile.defaultLeague;
  }
  syncProfileNavBtn();
  updatePlayer();
        return;
      }
      renderOptions(channel);
    } catch {}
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

    const renderRow = (ch) => {
      const isFav = state.favorites.includes(ch.id);
      const { current } = getChannelGuide(ch);
      const nowTxt = current?.title ? current.title : `${ch.options.length} ${ch.options.length === 1 ? 'opção' : 'opções'}`;
      return `
      <div class="channel-row">
        <button class="channel-item ${ch.id === state.channelId ? 'active' : ''}" data-id="${ch.id}">
          <span class="channel-item-left">
            <span class="channel-badge" style="background:${ch.color}">${ch.short}</span>
            <span class="channel-text-col">
              <span class="channel-name">${ch.name}</span>
              <span class="channel-now-sub">${nowTxt}</span>
            </span>
          </span>
          <span class="channel-options-count">${ch.options.length}</span>
        </button>
        <button class="fav-btn ${isFav ? 'active' : ''}" data-fav="${ch.id}" title="${isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}">
          ${isFav ? '★' : '☆'}
        </button>
      </div>`;
    };

    const favList = filtered.filter((ch) => state.favorites.includes(ch.id));
    const sportsList = filtered.filter((ch) => !state.favorites.includes(ch.id) && ch.category === 'sports');
    const generalList = filtered.filter((ch) => !state.favorites.includes(ch.id) && ch.category !== 'sports');

    const sections = [];
    if (favList.length) sections.push(`<div class="channel-group-title">⭐ Favoritos</div>${favList.map(renderRow).join('')}`);
    if (sportsList.length) sections.push(`<div class="channel-group-title">⚽ Desporto</div>${sportsList.map(renderRow).join('')}`);
    if (generalList.length) sections.push(`<div class="channel-group-title">📺 Generalistas &amp; Notícias</div>${generalList.map(renderRow).join('')}`);

    channelsList.innerHTML = sections.join('');

    channelsList.querySelectorAll('.channel-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        openChannelInPlayer(btn.dataset.id);
      });
    });

    channelsList.querySelectorAll('.fav-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(btn.dataset.fav);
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
              .map((u) => {
                const remId = `${ch.id}_${u.startMs}`;
                const hasRem = state.reminders.some((r) => r.id === remId);
                return `
                    <div class="program-next-item">
                      <span class="program-next-time">${formatTime(u.startMs)}</span>
                      <span class="program-next-name">${u.title}</span>
                      <button class="remind-btn ${hasRem ? 'active' : ''}" data-rem-id="${remId}" data-ch="${ch.id}" data-ch-name="${ch.name}" data-title="${u.title.replace(/"/g, '&quot;')}" data-start="${u.startMs}" title="Avisar 5 min antes">
                        ${hasRem ? '🔔 Ativo' : '🔔'}
                      </button>
                    </div>`;
              })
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

    guideGrid.querySelectorAll('.remind-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        toggleReminder({
          id: btn.dataset.remId,
          channelId: btn.dataset.ch,
          channelName: btn.dataset.chName,
          title: btn.dataset.title,
          startMs: Number(btn.dataset.start)
        });
      });
    });
  }

  function openChannelInPlayer(channelId) {
    state.channelId = channelId;
    state.optionIndex = 0;
    localStorage.setItem('guitv_last_channel', channelId);
    if (scoresLeagueSelect && state.profile?.defaultLeague && Array.from(scoresLeagueSelect.options).some((o) => o.value === state.profile.defaultLeague)) {
    scoresLeagueSelect.value = state.profile.defaultLeague;
  }
  syncProfileNavBtn();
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

  async function fetchStandingsData(sportPath) {
    let data = null;
    try {
      const res = await fetch(apiUrl(`/api/standings?path=${encodeURIComponent(sportPath)}`));
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        data = await res.json();
      }
    } catch {}

    if (!data) {
      const espnRes = await fetch(`https://site.web.api.espn.com/apis/v2/sports/${sportPath}/standings`);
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
            pts: isSoccer ? getStat(stats, ['points']) : isRacing ? getStat(stats, ['championshipPts', 'points']) : getStat(stats, ['winPercent', 'points']),
            note: entry.note ? { color: entry.note.color || '', description: entry.note.description || '' } : null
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
    return data;
  }

  function renderStandingsHTML(data, sportPath, highlightNames = []) {
    if (!data.groups || !data.groups.length) {
      return '<div class="empty-state">Sem dados de classificação disponíveis.</div>';
    }
    const isSoccer = sportPath.startsWith('soccer/');
    const isRacing = sportPath.startsWith('racing/');
    const lastCol = isSoccer || isRacing ? 'Pts' : '%V';
    const norm = (s) => (s || '').toLowerCase().trim();
    const hlSet = highlightNames.map(norm).filter(Boolean);

    const legendMap = new Map();
    data.groups.forEach((g) => {
      g.rows.forEach((r) => {
        if (r.note?.description && r.note?.color) {
          legendMap.set(r.note.description, r.note.color);
        }
      });
    });

    const tablesHtml = data.groups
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
              ${isSoccer ? '<th>G</th>' : ''}
              <th>Dif</th>
              <th>${lastCol}</th>
            </tr>
          </thead>
          <tbody>
            ${g.rows
              .map((r) => {
                const isHl = hlSet.some((h) => norm(r.name).includes(h) || h.includes(norm(r.name)));
                const zoneStyle = r.note?.color ? `style="border-left: 3px solid ${r.note.color};"` : '';
                const zoneTitle = r.note?.description ? `title="${r.note.description}"` : '';
                const goalsStr = r.gf !== '-' && r.ga !== '-' ? `${r.gf}:${r.ga}` : '-';
                return `
              <tr class="${isHl ? 'is-highlighted' : ''}">
                <td ${zoneStyle} ${zoneTitle}><strong>${r.pos}</strong></td>
                <td>
                  <div class="standings-club ${r.id ? 'fs-team-link' : ''}" ${r.id ? `data-team-id="${r.id}" data-team-path="${sportPath}"` : ''}>
                    ${r.logo ? `<img src="${r.logo}" alt="" loading="lazy" />` : ''}
                    <span>${r.name}</span>
                  </div>
                </td>
                <td>${r.played}</td>
                <td>${r.wins}</td>
                ${isSoccer ? `<td>${r.draws}</td>` : ''}
                <td>${r.losses}</td>
                ${isSoccer ? `<td class="muted-cell">${goalsStr}</td>` : ''}
                <td>${r.gd}</td>
                <td><strong>${r.pts}</strong></td>
              </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>`
      )
      .join('');

    const legendHtml = legendMap.size
      ? `<div class="standings-legend">${Array.from(legendMap.entries())
          .map(
            ([desc, color]) =>
              `<span class="standings-legend-item"><i style="background:${color}"></i>${desc}</span>`
          )
          .join('')}</div>`
      : '';

    return tablesHtml + legendHtml;
  }

  async function loadStandings(rawPath, programTitle = '') {
    if (!rawPath) {
      standingsTitle.textContent = 'Classificação';
      standingsDetectedBadge.textContent = 'Sem liga detetada';
      standingsBody.innerHTML = `<div class="empty-state">O programa atual (${programTitle || 'sem informação'}) não tem classificação associada. Podes escolher uma competição manualmente no seletor acima.</div>`;
      return;
    }

    const sportPath = rawPath.includes('/') ? rawPath : `soccer/${rawPath}`;
    if (Array.from(leagueSelect.options).some((o) => o.value === sportPath)) {
      leagueSelect.value = sportPath;
    }
    standingsDetectedBadge.textContent = programTitle ? `A dar agora: ${programTitle}` : 'Seleção manual';
    standingsBody.innerHTML = '<div class="empty-state">A carregar classificação real...</div>';

    try {
      const data = await fetchStandingsData(sportPath);
      standingsTitle.textContent = data.leagueName || 'Classificação';
      standingsBody.innerHTML = renderStandingsHTML(data, sportPath);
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
    renderZappingBar();
    checkChannelHealth(channel);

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

  // PWA Service Worker & Install Prompt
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

  // Reminders (EPG Notifications)
  async function toggleReminder(item) {
    const idx = state.reminders.findIndex((r) => r.id === item.id);
    if (idx !== -1) {
      state.reminders.splice(idx, 1);
      localStorage.setItem('guitv_reminders', JSON.stringify(state.reminders));
      renderGuide();
      showToast('Lembrete removido.');
      return;
    }

    if ('Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {}
    }

    state.reminders.push(item);
    localStorage.setItem('guitv_reminders', JSON.stringify(state.reminders));
    renderGuide();
    showToast(`Lembrete ativado para ${item.title} (${formatTime(item.startMs)}) 🔔`);
  }

  setInterval(() => {
    const now = Date.now();
    let changed = false;
    state.reminders = state.reminders.filter((r) => {
      if (now >= r.startMs - 5 * 60 * 1000) {
        changed = true;
        if (now < r.startMs + 15 * 60 * 1000) {
          showToast(`🔔 Vai começar em breve: ${r.title} (${r.channelName})`);
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('guiTV — Vai começar!', {
              body: `${r.title} no canal ${r.channelName}`,
              icon: 'icon-192.png'
            });
          }
        }
        return false;
      }
      return true;
    });
    if (changed) {
      localStorage.setItem('guitv_reminders', JSON.stringify(state.reminders));
      if (state.view === 'guide') renderGuide();
    }
  }, 20000);

  // Zapping (Previous / Next Channel)
  function zapChannel(delta) {
    const idx = CHANNELS.findIndex((c) => c.id === state.channelId);
    const nextIdx = (idx + delta + CHANNELS.length) % CHANNELS.length;
    openChannelInPlayer(CHANNELS[nextIdx].id);
  }

  prevChannelBtn.addEventListener('click', () => zapChannel(-1));
  nextChannelBtn.addEventListener('click', () => zapChannel(1));

  // Multi-Screen (Player 2)
  function loadPlayer2(channelId) {
    state.player2ChannelId = channelId;
    const ch = getChannel(channelId);
    const opt = ch.options[0];
    if (!opt) return;

    if (state.hls2) {
      state.hls2.destroy();
      state.hls2 = null;
    }

    if (opt.type === 'iframe') {
      video2.pause();
      video2.removeAttribute('src');
      video2.load();
      video2.classList.add('hidden');
      iframePlayer2.src = opt.url;
      iframePlayer2.classList.remove('hidden');
    } else {
      iframePlayer2.src = 'about:blank';
      iframePlayer2.classList.add('hidden');
      video2.classList.remove('hidden');
      if (window.Hls && window.Hls.isSupported()) {
        const hls2 = new window.Hls({ enableWorker: true, lowLatencyMode: true });
        state.hls2 = hls2;
        hls2.loadSource(opt.url);
        hls2.attachMedia(video2);
        hls2.on(window.Hls.Events.MANIFEST_PARSED, () => video2.play().catch(() => {}));
      } else if (video2.canPlayType('application/vnd.apple.mpegurl')) {
        video2.src = opt.url;
        video2.onloadedmetadata = () => video2.play().catch(() => {});
      }
    }
  }

  player2ChannelSelect.innerHTML = CHANNELS.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
  player2ChannelSelect.value = state.player2ChannelId;

  let antiPopupEnabled = true;
  if (antiPopupBtn) {
    antiPopupBtn.addEventListener('click', () => {
      antiPopupEnabled = !antiPopupEnabled;
      antiPopupBtn.classList.toggle('active', antiPopupEnabled);
      if (antiPopupEnabled) {
        iframePlayer.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-presentation');
        iframePlayer2.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-presentation');
        showToast('🛡️ Anti-Popup ativado.');
      } else {
        iframePlayer.removeAttribute('sandbox');
        iframePlayer2.removeAttribute('sandbox');
        showToast('Anti-Popup desativado para este player.');
      }
      if (scoresLeagueSelect && state.profile?.defaultLeague && Array.from(scoresLeagueSelect.options).some((o) => o.value === state.profile.defaultLeague)) {
    scoresLeagueSelect.value = state.profile.defaultLeague;
  }
  syncProfileNavBtn();
  updatePlayer();
      if (state.multiScreen) loadPlayer2(player2ChannelSelect.value);
    });
  }

  multiScreenBtn.addEventListener('click', () => {
    state.multiScreen = !state.multiScreen;
    multiScreenBtn.classList.toggle('active', state.multiScreen);
    playersStage.classList.toggle('multi-screen', state.multiScreen);
    player2Box.classList.toggle('hidden', !state.multiScreen);
    if (state.multiScreen) {
      loadPlayer2(player2ChannelSelect.value);
    } else {
      iframePlayer2.src = 'about:blank';
      video2.pause();
      if (state.hls2) {
        state.hls2.destroy();
        state.hls2 = null;
      }
    }
  });

  player2ChannelSelect.addEventListener('change', () => {
    if (state.multiScreen) loadPlayer2(player2ChannelSelect.value);
  });

  // Live Scores (Flashscore.pt Style)
  const MAIN_SCORE_LEAGUES = [
    'soccer/por.1',
    'soccer/uefa.champions',
    'soccer/uefa.europa',
    'soccer/eng.1',
    'soccer/esp.1',
    'soccer/ita.1',
    'soccer/ger.1',
    'soccer/fra.1',
    'basketball/nba'
  ];

  function toEspnDate(isoDate) {
    return (isoDate || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
  }

  function shiftIsoDate(isoDate, deltaDays) {
    const d = new Date(`${isoDate}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + deltaDays);
    return d.toISOString().slice(0, 10);
  }

  function renderZappingBar() {
    if (!zappingBar) return;
    if (!state.epg) {
      zappingBar.classList.add('hidden');
      return;
    }
    const items = [];
    for (const ch of CHANNELS) {
      if (ch.id === state.channelId || ch.category !== 'sports') continue;
      const { current } = getChannelGuide(ch);
      if (current?.title) {
        items.push({ ch, title: current.title });
      }
    }
    if (!items.length) {
      zappingBar.classList.add('hidden');
      return;
    }
    zappingBar.classList.remove('hidden');
    zappingBar.innerHTML = `<span class="bar-label">A dar agora:</span><div class="zapping-chips">${items
      .slice(0, 8)
      .map(
        ({ ch, title }) =>
          `<button type="button" class="zapping-chip" data-zap-ch="${ch.id}" title="${ch.name}: ${title}"><span class="zapping-badge" style="background:${ch.color}">${ch.short}</span><span class="zapping-prog">${title}</span></button>`
      )
      .join('')}</div>`;
  }

  if (zappingBar) {
    zappingBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.zapping-chip');
      if (btn) openChannelInPlayer(btn.dataset.zapCh);
    });
  }

  function playGoalSound() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.14, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.36);
      });
    } catch {}
  }

  function isFavTeam(teamId) {
    if (!teamId) return false;
    return state.favTeams.some((t) => String(t.id) === String(teamId));
  }

  async function toggleFavTeam(team) {
    if (!team?.id) return;
    const exists = isFavTeam(team.id);
    if (exists) {
      state.favTeams = state.favTeams.filter((t) => String(t.id) !== String(team.id));
      showToast(`${team.name} removida das equipas favoritas.`);
    } else {
      state.favTeams.push({ id: String(team.id), path: team.path, name: team.name, logo: team.logo || '' });
      if (!state.alertsEnabled) {
        state.alertsEnabled = true;
        localStorage.setItem('guitv_score_alerts', 'true');
        if (scoresAlertsBtn) {
          scoresAlertsBtn.classList.add('active');
          scoresAlertsBtn.textContent = '🔔 Alertas ON';
        }
      }
      if ('Notification' in window && Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch {}
      }
      showToast(`★ ${team.name} adicionada aos favoritos! Vais receber alertas de golo e eventos.`);
    }
    localStorage.setItem('guitv_fav_teams', JSON.stringify(state.favTeams));
    syncAccountData();
  }

  function sendMatchNotification(title, body) {
    showToast(body);
    if (state.alertsEnabled) {
      playGoalSound();
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body });
      }
    }
  }

  async function checkFavoriteAlerts(events) {
    if (!state.favMatches.length && !state.favTeams.length) return;
    for (const ev of events) {
      const tracked = state.favMatches.includes(ev.id) || isFavTeam(ev.home.id) || isFavTeam(ev.away.id);
      if (!tracked) continue;

      const prev = state.lastFavSnapshot.get(ev.id);
      const curScore = `${ev.home.score}-${ev.away.score}`;
      if (prev) {
        if (prev.state === 'pre' && ev.state === 'in') {
          sendMatchNotification('guiTV • Início de Jogo', `⚽ Começou: ${ev.home.name} vs ${ev.away.name}`);
        } else if (ev.state === 'in' && prev.score !== curScore) {
          sendMatchNotification('guiTV • GOLO / Placar', `⚽ GOLO! ${ev.home.name} ${ev.home.score} - ${ev.away.score} ${ev.away.name}`);
        } else if (prev.state === 'in' && ev.state === 'post') {
          sendMatchNotification('guiTV • Fim do Jogo', `🏁 Terminou: ${ev.home.name} ${ev.home.score} - ${ev.away.score} ${ev.away.name}`);
        }
      }
      state.lastFavSnapshot.set(ev.id, { state: ev.state, score: curScore });

      // Verificar eventos importantes (cartões vermelhos, golos detalhados) em jogos ao vivo
      if (ev.state === 'in' && state.alertsEnabled) {
        try {
          const summary = await fetchMatchSummaryData(ev.path, ev.id);
          const eventsList = summary.keyEvents || [];
          const prevCount = state.lastKeyEventCount.get(ev.id);
          if (typeof prevCount === 'number' && eventsList.length > prevCount) {
            const newItems = eventsList.slice(prevCount);
            for (const k of newItems) {
              if (k.redCard) {
                sendMatchNotification('guiTV • Cartão Vermelho', `🟥 ${ev.home.name} vs ${ev.away.name} (${k.clock}): ${k.text || 'Cartão vermelho'}`);
              } else if (k.scoringPlay && k.text) {
                sendMatchNotification('guiTV • Golo', `⚽ ${k.clock} • ${k.text}`);
              }
            }
          }
          state.lastKeyEventCount.set(ev.id, eventsList.length);
        } catch {}
      }
    }
  }

  async function pollFavoriteTeamsBackground() {
    if (!state.alertsEnabled || (!state.favTeams.length && !state.favMatches.length)) return;
    const paths = new Set(state.favTeams.map((t) => t.path).filter(Boolean));
    if (!paths.size) paths.add('soccer/por.1');
    const todayStr = toEspnDate(new Date().toISOString().slice(0, 10));
    try {
      const results = await Promise.allSettled([...paths].map((p) => fetchLeagueScores(p, todayStr)));
      const events = [];
      results.forEach((r) => {
        if (r.status === 'fulfilled' && Array.isArray(r.value?.events)) events.push(...r.value.events);
      });
      if (events.length) await checkFavoriteAlerts(events);
    } catch {}
  }

  function findLiveChannelForMatch(homeName, awayName, matchDateIso = '', matchState = 'in') {
    if (!state.epg) return null;
    const now = Date.now();
    const matchMs = matchDateIso ? new Date(matchDateIso).getTime() : 0;
    const stopWords = new Set(['club', 'clube', 'sport', 'real', 'city', 'united', 'athletic', 'atletico', 'deportivo', 'saint', 'santa', 'sao', 'calcio', 'foot', 'football']);
    const normalizeText = (txt) =>
      (txt || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

    const extractTokens = (name) => {
      const norm = normalizeText(name);
      const tokens = norm.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !stopWords.has(w));
      // Aliases comuns entre ESPN (EN) e EPG portuguesa (PT)
      if (norm.includes('internazionale')) tokens.push('inter');
      if (norm.includes('paris saint-germain') || norm.includes('paris sg')) tokens.push('psg', 'paris');
      if (norm.includes('wolverhampton')) tokens.push('wolves');
      if (norm.includes('tottenham')) tokens.push('spurs');
      if (norm.includes('bayern')) tokens.push('bayern');
      if (norm.includes('manchester city')) tokens.push('man. city', 'man city');
      if (norm.includes('manchester united')) tokens.push('man. united', 'man united', 'man. utd');
      return tokens;
    };

    const homeTokens = extractTokens(homeName);
    const awayTokens = extractTokens(awayName);
    if (!homeTokens.length && !awayTokens.length) return null;

    const matchesTokens = (title) => {
      const titleNorm = normalizeText(title);
      return homeTokens.some((w) => titleNorm.includes(w)) || awayTokens.some((w) => titleNorm.includes(w));
    };

    for (const ch of CHANNELS) {
      const programs = (ch.epgId && state.epg[ch.epgId]) || [];
      if (!programs.length) continue;
      if (matchState === 'in') {
        const cur = programs.find((p) => now >= p.startMs && now < p.stopMs && p.title && matchesTokens(p.title));
        if (cur) return { channel: ch, program: cur.title, startMs: cur.startMs, isFuture: false };
      } else if (matchState === 'pre' && matchMs) {
        const upcoming = programs.find(
          (p) => p.stopMs > now && Math.abs(p.startMs - matchMs) <= 2 * 3600 * 1000 && p.title && matchesTokens(p.title)
        );
        if (upcoming) return { channel: ch, program: upcoming.title, startMs: upcoming.startMs, isFuture: true };
      }
    }
    return null;
  }

  async function fetchLeagueScores(sportPath, datesStr) {
    try {
      const res = await fetch(apiUrl(`/api/scores?path=${encodeURIComponent(sportPath)}&dates=${encodeURIComponent(datesStr)}`));
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        return await res.json();
      }
    } catch {}

    const dateQuery = datesStr && datesStr.length === 8 ? `?dates=${datesStr}` : '';
    const espnRes = await fetch(`https://site.web.api.espn.com/apis/site/v2/sports/${sportPath}/scoreboard${dateQuery}`);
    if (!espnRes.ok) throw new Error(`HTTP ${espnRes.status}`);
    const json = await espnRes.json();
    const leagueName = json.leagues?.[0]?.name || sportPath;
    const leagueLogo = json.leagues?.[0]?.logos?.[0]?.href || '';
    const events = (json.events || []).map((ev) => {
      const comp = ev.competitions?.[0] || {};
      const competitors = comp.competitors || [];
      const home = competitors.find((c) => c.homeAway === 'home') || competitors[0] || {};
      const away = competitors.find((c) => c.homeAway === 'away') || competitors[1] || {};
      const st = ev.status?.type || {};
      return {
        id: ev.id,
        path: sportPath,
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
    return { path: sportPath, leagueName, leagueLogo, events };
  }

  function renderScoresList() {
    const allEvents = state.scoresEvents || [];
    const liveTotal = allEvents.filter((e) => e.state === 'in').length;
    if (liveCountBadge) liveCountBadge.textContent = String(liveTotal);

    const q = (state.scoresSearch || '').toLowerCase().trim();
    const filtered = allEvents.filter((ev) => {
      if (state.scoresStatus === 'fav' && !state.favMatches.includes(ev.id) && !isFavTeam(ev.home.id) && !isFavTeam(ev.away.id)) return false;
      if (state.scoresStatus === 'in' && ev.state !== 'in') return false;
      if (state.scoresStatus === 'post' && ev.state !== 'post') return false;
      if (state.scoresStatus === 'pre' && ev.state !== 'pre') return false;
      if (q) {
        const hay = `${ev.home.name} ${ev.away.name} ${ev.leagueName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (scoresMetaBar) {
      scoresMetaBar.textContent = `${filtered.length} jogo(s) • ${liveTotal} ao vivo • Atualizado às ${new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
    }

    let teamsMatchHtml = '';
    if (q.length >= 2) {
      ensureTeamsDirectory();
      const normQ = q.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const matchedTeams = (state.teamsDirectory || [])
        .filter((t) => {
          const hay = `${t.name} ${t.shortName}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
          return hay.includes(normQ);
        })
        .slice(0, 12);
      if (matchedTeams.length) {
        teamsMatchHtml = `
        <div class="fs-league-group fs-teams-search-box">
          <div class="fs-league-header">
            <div class="fs-league-title"><span>🔍 Equipas encontradas</span></div>
            <span class="fs-league-count">${matchedTeams.length}</span>
          </div>
          <div class="fs-teams-search-grid">
            ${matchedTeams
              .map(
                (t) => `
              <button type="button" class="fs-team-search-chip fs-team-link" data-team-id="${t.id}" data-team-path="${t.path}">
                ${t.logo ? `<img src="${t.logo}" alt="" loading="lazy" />` : ''}
                <span class="fs-team-search-text">
                  <strong>${t.name}${isFavTeam(t.id) ? ' ★' : ''}</strong>
                  <small>${t.leagueName}</small>
                </span>
              </button>`
              )
              .join('')}
          </div>
        </div>`;
      }
    }

    if (!filtered.length) {
      scoresGrid.innerHTML = teamsMatchHtml + (teamsMatchHtml ? '' : '<div class="empty-state">Sem jogos encontrados para os filtros selecionados.</div>');
      return;
    }

    const grouped = new Map();
    filtered.forEach((ev) => {
      const key = ev.path || ev.leagueName;
      if (!grouped.has(key)) {
        grouped.set(key, { leagueName: ev.leagueName || key, leagueLogo: ev.leagueLogo || '', path: ev.path, events: [] });
      }
      grouped.get(key).events.push(ev);
    });

    scoresGrid.innerHTML =
      teamsMatchHtml +
      Array.from(grouped.values())
      .map(
        (grp) => `
      <div class="fs-league-group">
        <div class="fs-league-header">
          <div class="fs-league-title">
            ${grp.leagueLogo ? `<img src="${grp.leagueLogo}" alt="" loading="lazy" />` : ''}
            <span>${grp.leagueName}</span>
          </div>
          <span class="fs-league-count">${grp.events.length}</span>
        </div>
        <div class="fs-matches-list">
          ${grp.events
            .map((ev) => {
              const isLive = ev.state === 'in';
              const isPre = ev.state === 'pre';
              const isFav = state.favMatches.includes(ev.id);
              const timeLabel = isLive
                ? `<span class="fs-time live"><span class="dot"></span> ${ev.clock || ev.detail || 'AO VIVO'}</span>`
                : isPre
                  ? `<span class="fs-time">${ev.date ? formatTime(new Date(ev.date).getTime()) : ev.detail}</span>`
                  : `<span class="fs-time post">${ev.detail || 'FIM'}</span>`;
              const tvMatch = ev.state !== 'post' ? findLiveChannelForMatch(ev.home.name, ev.away.name, ev.date, ev.state) : null;
              const liveCh = tvMatch?.channel || null;
              return `
            <div class="fs-match-row ${isLive ? 'is-live' : ''}" data-event-id="${ev.id}" data-path="${ev.path}">
              <button type="button" class="fs-fav-btn ${isFav ? 'active' : ''}" data-fav-id="${ev.id}" title="Favorito">${isFav ? '★' : '☆'}</button>
              <div class="fs-match-time">${timeLabel}</div>
              <div class="fs-match-teams">
                <div class="fs-team-line ${ev.home.winner ? 'winner' : ''}">
                  <div class="fs-team-info ${ev.home.id ? 'fs-team-link' : ''}" ${ev.home.id ? `data-team-id="${ev.home.id}" data-team-path="${ev.path}"` : ''}>
                    ${ev.home.logo ? `<img src="${ev.home.logo}" alt="" loading="lazy" />` : ''}
                    <span>${ev.home.name}${isFavTeam(ev.home.id) ? ' ★' : ''}</span>
                  </div>
                  <span class="fs-team-score ${isLive ? 'live' : ''}">${isPre ? '-' : ev.home.score}</span>
                </div>
                <div class="fs-team-line ${ev.away.winner ? 'winner' : ''}">
                  <div class="fs-team-info ${ev.away.id ? 'fs-team-link' : ''}" ${ev.away.id ? `data-team-id="${ev.away.id}" data-team-path="${ev.path}"` : ''}>
                    ${ev.away.logo ? `<img src="${ev.away.logo}" alt="" loading="lazy" />` : ''}
                    <span>${ev.away.name}${isFavTeam(ev.away.id) ? ' ★' : ''}</span>
                  </div>
                  <span class="fs-team-score ${isLive ? 'live' : ''}">${isPre ? '-' : ev.away.score}</span>
                </div>
              </div>
              <div class="fs-match-actions">
                ${
                  liveCh
                    ? tvMatch.isFuture
                      ? `<button type="button" class="fs-tv-badge" data-watch-ch="${liveCh.id}" title="Transmissão prevista em ${liveCh.name}: ${tvMatch.program}">📺 ${liveCh.short} • ${formatTime(tvMatch.startMs)}</button>`
                      : `<button type="button" class="fs-watch-btn" data-watch-ch="${liveCh.id}" title="Ver em direto em ${liveCh.name}">📺 ${liveCh.short}</button>`
                    : ''
                }
                <span class="fs-detail-arrow">›</span>
              </div>
            </div>`;
            })
            .join('')}
        </div>
      </div>`
      )
      .join('');
  }

  let teamsDirectoryPromise = null;
  function ensureTeamsDirectory() {
    if (state.teamsDirectoryLoaded || teamsDirectoryPromise) return teamsDirectoryPromise;
    const leagues = [
      { path: 'soccer/por.1', name: 'Liga Portugal Betclic' },
      { path: 'soccer/eng.1', name: 'Premier League' },
      { path: 'soccer/esp.1', name: 'La Liga' },
      { path: 'soccer/ita.1', name: 'Serie A' },
      { path: 'soccer/ger.1', name: 'Bundesliga' },
      { path: 'soccer/fra.1', name: 'Ligue 1' },
      { path: 'basketball/nba', name: 'NBA' }
    ];
    teamsDirectoryPromise = Promise.allSettled(
      leagues.map(async (lg) => {
        const res = await fetch(`https://site.web.api.espn.com/apis/site/v2/sports/${lg.path}/teams?limit=100`);
        if (!res.ok) return [];
        const j = await res.json();
        const raw = j.sports?.[0]?.leagues?.[0]?.teams || [];
        return raw.map((x) => ({
          id: x.team?.id || '',
          name: x.team?.displayName || x.team?.name || '-',
          shortName: x.team?.shortDisplayName || x.team?.abbreviation || '',
          logo: x.team?.logos?.[0]?.href || '',
          path: lg.path,
          leagueName: lg.name
        }));
      })
    ).then((results) => {
      const seen = new Set();
      const all = [];
      results.forEach((r) => {
        if (r.status === 'fulfilled') {
          r.value.forEach((t) => {
            const key = `${t.path}:${t.id}`;
            if (t.id && !seen.has(key)) {
              seen.add(key);
              all.push(t);
            }
          });
        }
      });
      state.teamsDirectory = all;
      state.teamsDirectoryLoaded = true;
      if (state.view === 'scores' && (state.scoresSearch || '').trim().length >= 2) {
        renderScoresList();
      }
    });
    return teamsDirectoryPromise;
  }

  async function loadScores(sportPath, silent = false) {
    ensureTeamsDirectory();
    if (!silent) {
      scoresGrid.innerHTML = '<div class="empty-state">A carregar jogos e resultados reais...</div>';
    }
    const datesStr = toEspnDate(state.scoresDate);
    if (scoresDateInput && scoresDateInput.value !== state.scoresDate) {
      scoresDateInput.value = state.scoresDate;
    }

    try {
      const pathsToFetch = sportPath === 'all' ? MAIN_SCORE_LEAGUES : [sportPath];
      const results = await Promise.allSettled(pathsToFetch.map((p) => fetchLeagueScores(p, datesStr)));
      const events = [];
      results.forEach((r) => {
        if (r.status === 'fulfilled' && Array.isArray(r.value?.events)) {
          events.push(...r.value.events);
        }
      });
      state.scoresEvents = events;
      checkFavoriteAlerts(events);
      renderScoresList();
    } catch (err) {
      if (!silent) {
        scoresGrid.innerHTML = `<div class="empty-state">Erro ao carregar resultados: ${err.message}</div>`;
      }
    }
  }

  async function fetchMatchSummaryData(sportPath, eventId) {
    try {
      const res = await fetch(apiUrl(`/api/scores?path=${encodeURIComponent(sportPath)}&event=${encodeURIComponent(eventId)}`));
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) return await res.json();
    } catch {}

    const espnRes = await fetch(`https://site.web.api.espn.com/apis/site/v2/sports/${sportPath}/summary?event=${eventId}`);
    if (!espnRes.ok) throw new Error(`Summary HTTP ${espnRes.status}`);
    const json = await espnRes.json();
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
      id: eventId,
      path: sportPath,
      leagueName: json.header?.league?.name || sportPath,
      date: comp.date || '',
      state: st.state || 'pre',
      detail: st.shortDetail || st.description || '',
      venue: json.gameInfo?.venue?.fullName || '',
      city: json.gameInfo?.venue?.address?.city || '',
      attendance: json.gameInfo?.attendance || null,
      home: { id: home.id || '', name: home.team?.displayName || '-', logo: home.team?.logos?.[0]?.href || '', score: home.score ?? '' },
      away: { id: away.id || '', name: away.team?.displayName || '-', logo: away.team?.logos?.[0]?.href || '', score: away.score ?? '' },
      keyEvents,
      stats,
      rosters,
      lastFive,
      h2h,
      leaders
    };
  }

  async function renderMatchModalTab(tab) {
    const m = state.activeMatch;
    if (!m) return;
    if (tab === 'summary') {
      const importantEvents = (m.keyEvents || []).filter((k) => {
        const tp = (k.type || '').toLowerCase();
        const tx = (k.text || '').toLowerCase();
        if (k.scoringPlay || k.redCard || k.yellowCard) return true;
        if (/substit/i.test(tp) || /replaces|substitution/i.test(tx)) return true;
        if (/penalty|var/i.test(tp)) return true;
        return false;
      });
      const eventsHtml = importantEvents.length
        ? `<div class="fs-events-list">${importantEvents
            .map((k) => {
              const tp = (k.type || '').toLowerCase();
              const isSub = /substit/i.test(tp) || /replaces|substitution/i.test(k.text || '');
              const icon = k.scoringPlay ? '⚽' : k.redCard ? '🟥' : k.yellowCard ? '🟨' : isSub ? '🔄' : '📌';
              const sideCls = k.isHome === true ? 'home' : k.isHome === false ? 'away' : '';
              return `<div class="fs-event-item ${sideCls}">
                <span class="fs-event-min">${k.clock || '-'}</span>
                <span class="fs-event-icon">${icon}</span>
                <span class="fs-event-text">${k.text || k.type}</span>
              </div>`;
            })
            .join('')}</div>`
        : '<div class="empty-state">Sem golos, cartões ou substituições registados.</div>';

      const formHtml = m.lastFive?.length
        ? `<div class="fs-form-section">
            <h4>Últimos 5 Jogos</h4>
            <div class="fs-form-grid">${m.lastFive
              .map(
                (lf) => `<div class="fs-form-team">
                <div class="fs-form-name">${lf.teamName}</div>
                <div class="fs-form-pills">${lf.events
                  .map((e) => {
                    const cls = e.result === 'W' ? 'win' : e.result === 'L' ? 'loss' : 'draw';
                    const lbl = e.result === 'W' ? 'V' : e.result === 'L' ? 'D' : 'E';
                    return `<span class="fs-form-pill ${cls}" title="${e.opponent} (${e.score})">${lbl}</span>`;
                  })
                  .join('')}</div>
              </div>`
              )
              .join('')}</div>
          </div>`
        : '';

      const infoHtml = m.venue
        ? `<div class="fs-venue-info">🏟️ ${m.venue}${m.city ? `, ${m.city}` : ''}${m.attendance ? ` • Público: ${Number(m.attendance).toLocaleString('pt-PT')}` : ''}</div>`
        : '';

      matchModalBody.innerHTML = infoHtml + eventsHtml + formHtml;
    } else if (tab === 'stats') {
      if (m.state === 'pre' || !m.stats?.length) {
        matchModalBody.innerHTML =
          m.state === 'pre'
            ? '<div class="empty-state">O jogo ainda não começou. As estatísticas ficam disponíveis durante a partida.</div>'
            : '<div class="empty-state">Estatísticas ainda não disponíveis para este jogo.</div>';
        return;
      }
      matchModalBody.innerHTML = `<div class="fs-stats-list">${m.stats
        .map((s) => {
          const hVal = parseFloat(String(s.home).replace('%', '')) || 0;
          const aVal = parseFloat(String(s.away).replace('%', '')) || 0;
          const total = hVal + aVal || 1;
          const hPct = Math.round((hVal / total) * 100);
          return `<div class="fs-stat-row">
            <div class="fs-stat-nums">
              <span>${s.home}</span>
              <span class="fs-stat-label">${s.name}</span>
              <span>${s.away}</span>
            </div>
            <div class="fs-stat-bar">
              <div class="fs-stat-bar-home" style="width:${hPct}%"></div>
              <div class="fs-stat-bar-away" style="width:${100 - hPct}%"></div>
            </div>
          </div>`;
        })
        .join('')}</div>`;
    } else if (tab === 'lineups') {
      const leadersHtml = m.leaders?.length
        ? `<div class="fs-leaders-section">
            <h4>Melhores Marcadores &amp; Destaques</h4>
            <div class="fs-lineups-grid">${m.leaders
              .map(
                (team) => `<div class="fs-lineup-col">
                <div class="fs-form-name">${team.teamName}</div>
                ${team.categories
                  .map(
                    (cat) => `<div class="fs-leader-cat">
                    <span class="fs-leader-cat-title">${cat.name}</span>
                    ${cat.items
                      .map(
                        (it) => `<div class="fs-player-row">
                        <span class="fs-jersey">${it.jersey || '-'}</span>
                        <span class="fs-player-name">${it.name}</span>
                        <span class="fs-player-pos"><strong>${it.value}</strong></span>
                      </div>`
                      )
                      .join('')}
                  </div>`
                  )
                  .join('')}
              </div>`
              )
              .join('')}</div>
          </div>`
        : '';

      if (!m.rosters?.length && !leadersHtml) {
        matchModalBody.innerHTML = '<div class="empty-state">Onzes iniciais ainda não divulgados.</div>';
        return;
      }
      const rostersHtml = m.rosters?.length
        ? `<div class="fs-lineups-grid">${m.rosters
            .map(
              (r) => `<div class="fs-lineup-col">
              <h4>${r.teamName} ${r.formation ? `<span class="fs-formation">${r.formation}</span>` : ''}</h4>
              <div class="fs-players-list">${r.players
                .map(
                  (p) => `<div class="fs-player-row ${p.starter ? 'starter' : 'sub'}">
                  <span class="fs-jersey">${p.jersey || '-'}</span>
                  <span class="fs-player-name">${p.name}</span>
                  <span class="fs-player-pos">${p.position}</span>
                </div>`
                )
                .join('')}</div>
            </div>`
            )
            .join('')}</div>`
        : '';
      matchModalBody.innerHTML = rostersHtml + leadersHtml;
    } else if (tab === 'h2h') {
      if (!m.h2h?.events?.length) {
        matchModalBody.innerHTML = '<div class="empty-state">Sem histórico de confrontos diretos disponíveis.</div>';
        return;
      }
      matchModalBody.innerHTML = `
        ${m.h2h.summary ? `<div class="fs-h2h-summary">${m.h2h.summary}</div>` : ''}
        <div class="fs-h2h-list">${m.h2h.events
          .map(
            (ev) => `<div class="fs-h2h-row">
            <div class="fs-h2h-meta">${ev.date ? new Date(ev.date).toLocaleDateString('pt-PT') : ''} • ${ev.competition}</div>
            <div class="fs-h2h-scoreline">
              <span class="${ev.home.winner ? 'winner' : ''}">${ev.home.name}</span>
              <strong>${ev.home.score} - ${ev.away.score}</strong>
              <span class="${ev.away.winner ? 'winner' : ''}">${ev.away.name}</span>
            </div>
          </div>`
          )
          .join('')}</div>`;
    } else if (tab === 'standings') {
      matchModalBody.innerHTML = '<div class="empty-state">A carregar classificação...</div>';
      try {
        const stData = await fetchStandingsData(m.path);
        matchModalBody.innerHTML = renderStandingsHTML(stData, m.path, [m.home.name, m.away.name]);
      } catch (err) {
        matchModalBody.innerHTML = `<div class="empty-state">${err.message}</div>`;
      }
    }
  }

  async function openMatchModal(sportPath, eventId) {
    matchModal.classList.remove('hidden');
    matchModalLeague.textContent = 'A carregar...';
    matchModalScoreboard.innerHTML = '';
    matchModalBody.innerHTML = '<div class="empty-state">A carregar detalhes do jogo...</div>';
    matchModalTabs.querySelectorAll('.filter-pill').forEach((b, i) => b.classList.toggle('active', i === 0));

    try {
      const m = await fetchMatchSummaryData(sportPath, eventId);
      state.activeMatch = m;
      const isLive = m.state === 'in';
      const isPre = m.state === 'pre';
      const liveMatch = m.state !== 'post' ? findLiveChannelForMatch(m.home.name, m.away.name, m.date, m.state) : null;
      const liveCh = liveMatch?.channel || null;
      const watchBtnLabel = liveCh
        ? liveMatch.isFuture
          ? `📺 Dá na ${liveCh.name} (${formatTime(liveMatch.startMs)})`
          : `▶ Ver em Direto na ${liveCh.name}`
        : '';
      matchModalLeague.textContent = `${m.leagueName} • ${m.date ? new Date(m.date).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}`;
      matchModalScoreboard.innerHTML = `
        <div class="fs-modal-team ${m.home.id ? 'fs-team-link' : ''}" ${m.home.id ? `data-team-id="${m.home.id}" data-team-path="${m.path}"` : ''}>
          ${m.home.logo ? `<img src="${m.home.logo}" alt="" />` : ''}
          <span>${m.home.name}</span>
        </div>
        <div class="fs-modal-score-box">
          <div class="fs-modal-score">${isPre ? 'vs' : `${m.home.score} - ${m.away.score}`}</div>
          <div class="fs-modal-status ${isLive ? 'live' : ''}">${isLive ? `🔴 ${m.detail || 'AO VIVO'}` : m.detail}</div>
          ${liveCh ? `<button type="button" class="fs-modal-watch-btn" id="modalWatchChannelBtn" data-ch-id="${liveCh.id}">${watchBtnLabel}</button>` : ''}
        </div>
        <div class="fs-modal-team ${m.away.id ? 'fs-team-link' : ''}" ${m.away.id ? `data-team-id="${m.away.id}" data-team-path="${m.path}"` : ''}>
          ${m.away.logo ? `<img src="${m.away.logo}" alt="" />` : ''}
          <span>${m.away.name}</span>
        </div>`;
      const modalWatchBtn = document.getElementById('modalWatchChannelBtn');
      if (modalWatchBtn) {
        modalWatchBtn.addEventListener('click', () => {
          matchModal.classList.add('hidden');
          openChannelInPlayer(modalWatchBtn.dataset.chId);
          switchView('player');
        });
      }
      await renderMatchModalTab('summary');
    } catch (err) {
      matchModalBody.innerHTML = `<div class="empty-state">Erro ao carregar detalhes: ${err.message}</div>`;
    }
  }

  scoresGrid.addEventListener('click', (e) => {
    const favBtn = e.target.closest('.fs-fav-btn');
    if (favBtn) {
      e.stopPropagation();
      const id = favBtn.dataset.favId;
      if (state.favMatches.includes(id)) {
        state.favMatches = state.favMatches.filter((x) => x !== id);
      } else {
        state.favMatches.push(id);
      }
      localStorage.setItem('guitv_fav_matches', JSON.stringify(state.favMatches));
      renderScoresList();
      return;
    }

    const watchBtn = e.target.closest('.fs-watch-btn, .fs-tv-badge');
    if (watchBtn) {
      e.stopPropagation();
      openChannelInPlayer(watchBtn.dataset.watchCh);
      switchView('player');
      return;
    }

    const teamLink = e.target.closest('.fs-team-link');
    if (teamLink && teamLink.dataset.teamId) {
      e.stopPropagation();
      openTeamPage(teamLink.dataset.teamPath, teamLink.dataset.teamId);
      return;
    }

    const row = e.target.closest('.fs-match-row');
    if (row) {
      openMatchModal(row.dataset.path, row.dataset.eventId);
    }
  });

  if (scoresAlertsBtn) {
    const syncAlertsBtn = () => {
      scoresAlertsBtn.classList.toggle('active', state.alertsEnabled);
      scoresAlertsBtn.textContent = state.alertsEnabled ? '🔔 Alertas ON' : '🔔 Alertas';
    };
    syncAlertsBtn();
    scoresAlertsBtn.addEventListener('click', async () => {
      state.alertsEnabled = !state.alertsEnabled;
      localStorage.setItem('guitv_score_alerts', JSON.stringify(state.alertsEnabled));
      syncAlertsBtn();
      if (state.alertsEnabled) {
        playGoalSound();
        if ('Notification' in window && Notification.permission === 'default') {
          try { await Notification.requestPermission(); } catch {}
        }
        showToast('🔔 Alertas de golo e início ativados para os jogos ★ favoritos.');
      } else {
        showToast('Alertas de jogos desativados.');
      }
    });
  }

  if (scoresStatusTabs) {
    scoresStatusTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      scoresStatusTabs.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.scoresStatus = btn.dataset.status;
      renderScoresList();
    });
  }

  if (scoresDateInput) {
    scoresDateInput.value = state.scoresDate;
    scoresDateInput.addEventListener('change', () => {
      if (scoresDateInput.value) {
        state.scoresDate = scoresDateInput.value;
        loadScores(scoresLeagueSelect.value);
      }
    });
  }
  if (scoresPrevDayBtn) {
    scoresPrevDayBtn.addEventListener('click', () => {
      state.scoresDate = shiftIsoDate(state.scoresDate, -1);
      loadScores(scoresLeagueSelect.value);
    });
  }
  if (scoresTodayBtn) {
    scoresTodayBtn.addEventListener('click', () => {
      state.scoresDate = new Date().toISOString().slice(0, 10);
      loadScores(scoresLeagueSelect.value);
    });
  }
  if (scoresNextDayBtn) {
    scoresNextDayBtn.addEventListener('click', () => {
      state.scoresDate = shiftIsoDate(state.scoresDate, 1);
      loadScores(scoresLeagueSelect.value);
    });
  }
  if (scoresSearchInput) {
    scoresSearchInput.addEventListener('input', () => {
      state.scoresSearch = scoresSearchInput.value;
      renderScoresList();
    });
  }
  if (closeMatchModalBtn) {
    closeMatchModalBtn.addEventListener('click', () => matchModal.classList.add('hidden'));
  }
  if (matchModal) {
    matchModal.addEventListener('click', (e) => {
      if (e.target === matchModal) matchModal.classList.add('hidden');
    });
  }
  if (matchModalTabs) {
    matchModalTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      matchModalTabs.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderMatchModalTab(btn.dataset.tab);
    });
  }

  // Team Page (Futuros Eventos, Resultados Anteriores, Constituição, Classificação)
  async function fetchTeamPageData(sportPath, teamId) {
    try {
      const res = await fetch(apiUrl(`/api/scores?path=${encodeURIComponent(sportPath)}&team=${encodeURIComponent(teamId)}`));
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) return await res.json();
    } catch {}

    const base = `https://site.web.api.espn.com/apis/site/v2/sports/${sportPath}/teams/${teamId}`;
    const [infoRes, pastRes, futRes, rosRes] = await Promise.all([
      fetch(base),
      fetch(`${base}/schedule`),
      fetch(`${base}/schedule?fixture=true`),
      fetch(`${base}/roster`)
    ]);
    if (!infoRes.ok) throw new Error(`Team HTTP ${infoRes.status}`);
    const [infoJson, pastJson, futJson, rosJson] = await Promise.all([
      infoRes.json(),
      pastRes.ok ? pastRes.json() : Promise.resolve({ events: [] }),
      futRes.ok ? futRes.json() : Promise.resolve({ events: [] }),
      rosRes.ok ? rosRes.json() : Promise.resolve({ athletes: [] })
    ]);
    const mapSched = (ev) => {
      const comp = ev.competitions?.[0] || {};
      const cs = comp.competitors || [];
      const home = cs.find((c) => c.homeAway === 'home') || cs[0] || {};
      const away = cs.find((c) => c.homeAway === 'away') || cs[1] || {};
      const st = comp.status?.type || {};
      const me = cs.find((c) => String(c.team?.id) === String(teamId)) || {};
      const opp = cs.find((c) => String(c.team?.id) !== String(teamId)) || {};
      let outcome = '';
      if (st.state === 'post') outcome = me.winner ? 'W' : opp.winner ? 'L' : 'D';
      return {
        id: ev.id,
        path: sportPath,
        date: ev.date || comp.date || '',
        leagueName: comp.league?.name || ev.season?.displayName || sportPath,
        state: st.state || 'pre',
        detail: st.shortDetail || st.description || '',
        outcome,
        home: { id: home.team?.id || '', name: home.team?.shortDisplayName || home.team?.displayName || '-', logo: home.team?.logo || home.team?.logos?.[0]?.href || '', score: home.score?.displayValue ?? home.score ?? '', winner: Boolean(home.winner) },
        away: { id: away.team?.id || '', name: away.team?.shortDisplayName || away.team?.displayName || '-', logo: away.team?.logo || away.team?.logos?.[0]?.href || '', score: away.score?.displayValue ?? away.score ?? '', winner: Boolean(away.winner) }
      };
    };
    let rawAthletes = rosJson.athletes || [];
    if (rawAthletes.length && Array.isArray(rawAthletes[0]?.items)) rawAthletes = rawAthletes.flatMap((g) => g.items || []);
    const t = infoJson.team || {};
    return {
      id: t.id || teamId,
      path: sportPath,
      name: t.displayName || t.name || '-',
      shortName: t.shortDisplayName || t.abbreviation || '',
      logo: t.logos?.[0]?.href || '',
      color: t.color ? `#${t.color}` : '#0284c7',
      record: t.record?.items?.[0]?.summary || '',
      standingSummary: t.standingSummary || '',
      leagueName: t.defaultLeague?.name || sportPath,
      upcoming: (futJson.events || []).map(mapSched),
      results: (pastJson.events || []).map(mapSched).reverse(),
      roster: rawAthletes.map((a) => ({
        name: a.displayName || a.fullName || '-',
        jersey: a.jersey || '-',
        position: a.position?.displayName || a.position?.abbreviation || 'Outro',
        posAbbr: a.position?.abbreviation || '-',
        age: a.age || '',
        country: a.citizenship || a.flag?.alt || ''
      }))
    };
  }

  function renderTeamMatchesHTML(list, isUpcoming) {
    if (!list.length) {
      return `<div class="empty-state">${isUpcoming ? 'Sem próximos jogos agendados.' : 'Sem resultados anteriores registados.'}</div>`;
    }
    return `<div class="fs-league-group"><div class="fs-matches-list">${list
      .map((ev) => {
        const isLive = ev.state === 'in';
        const isPre = ev.state === 'pre';
        const dt = ev.date ? new Date(ev.date) : null;
        const dateStr = dt ? dt.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' }) : '';
        const timeStr = dt ? formatTime(dt.getTime()) : '';
        const badge = isLive
          ? '<span class="live-tag"><span class="dot"></span> VIVO</span>'
          : ev.outcome
            ? `<span class="fs-form-pill ${ev.outcome === 'W' ? 'win' : ev.outcome === 'L' ? 'loss' : 'draw'}">${ev.outcome === 'W' ? 'V' : ev.outcome === 'L' ? 'D' : 'E'}</span>`
            : '';
        const tvMatch = !isPre && !isLive ? null : findLiveChannelForMatch(ev.home.name, ev.away.name, ev.date, isLive ? 'in' : 'pre');
        const timeCell = isLive
          ? `<span class="fs-time live">${ev.detail || 'AO VIVO'}</span>`
          : `<span class="fs-time">${isUpcoming ? `${dateStr} • ${timeStr}` : dateStr}</span>`;
        const tvBtn = tvMatch
          ? isLive
            ? `<button type="button" class="fs-watch-btn" data-watch-ch="${tvMatch.channel.id}">📺 ${tvMatch.channel.short}</button>`
            : `<button type="button" class="fs-tv-badge" data-watch-ch="${tvMatch.channel.id}">📺 ${tvMatch.channel.short}</button>`
          : '';
        return `
      <div class="fs-match-row ${isLive ? 'is-live' : ''}" data-event-id="${ev.id}" data-path="${ev.path}">
        <div class="team-outcome-cell">${badge || `<span class="fs-time">${dateStr}</span>`}</div>
        <div class="fs-match-time">${timeCell}</div>
        <div class="fs-match-teams">
          <div class="fs-team-line ${ev.home.winner ? 'winner' : ''}">
            <div class="fs-team-info ${ev.home.id ? 'fs-team-link' : ''}" ${ev.home.id ? `data-team-id="${ev.home.id}" data-team-path="${ev.path}"` : ''}>
              ${ev.home.logo ? `<img src="${ev.home.logo}" alt="" loading="lazy" />` : ''}
              <span>${ev.home.name}</span>
            </div>
            <span class="fs-team-score ${isLive ? 'live' : ''}">${isPre ? '-' : ev.home.score}</span>
          </div>
          <div class="fs-team-line ${ev.away.winner ? 'winner' : ''}">
            <div class="fs-team-info ${ev.away.id ? 'fs-team-link' : ''}" ${ev.away.id ? `data-team-id="${ev.away.id}" data-team-path="${ev.path}"` : ''}>
              ${ev.away.logo ? `<img src="${ev.away.logo}" alt="" loading="lazy" />` : ''}
              <span>${ev.away.name}</span>
            </div>
            <span class="fs-team-score ${isLive ? 'live' : ''}">${isPre ? '-' : ev.away.score}</span>
          </div>
        </div>
        <div class="fs-match-actions">
          ${tvBtn}
          <span class="fs-detail-arrow">›</span>
        </div>
      </div>`;
      })
      .join('')}</div></div>`;
  }

  async function renderTeamTab(tab) {
    const t = state.activeTeam;
    if (!t) return;
    state.activeTeamTab = tab;
    if (tab === 'upcoming') {
      teamBody.innerHTML = renderTeamMatchesHTML(t.upcoming || [], true);
    } else if (tab === 'results') {
      teamBody.innerHTML = renderTeamMatchesHTML(t.results || [], false);
    } else if (tab === 'roster') {
      if (!t.roster?.length) {
        teamBody.innerHTML = '<div class="empty-state">Constituição do plantel indisponível para esta equipa.</div>';
        return;
      }
      const byPos = new Map();
      t.roster.forEach((p) => {
        const key = p.position || 'Plantel';
        if (!byPos.has(key)) byPos.set(key, []);
        byPos.get(key).push(p);
      });
      teamBody.innerHTML = `<div class="team-roster-groups">${Array.from(byPos.entries())
        .map(
          ([pos, players]) => `
        <div class="team-roster-card">
          <h3 class="team-roster-title">${pos} <span class="count-pill">${players.length}</span></h3>
          <div class="team-roster-grid">${players
            .map(
              (p) => `
            <div class="team-player-card">
              <span class="team-player-num">${p.jersey}</span>
              <div class="team-player-meta">
                <span class="team-player-name">${p.name}</span>
                <span class="team-player-sub">${[p.country, p.age ? `${p.age} anos` : ''].filter(Boolean).join(' • ') || p.posAbbr}</span>
              </div>
            </div>`
            )
            .join('')}</div>
        </div>`
        )
        .join('')}</div>`;
    } else if (tab === 'standings') {
      teamBody.innerHTML = '<div class="empty-state">A carregar classificação...</div>';
      try {
        const stData = await fetchStandingsData(t.path);
        teamBody.innerHTML = renderStandingsHTML(stData, t.path, [t.name, t.shortName]);
      } catch (err) {
        teamBody.innerHTML = `<div class="empty-state">${err.message}</div>`;
      }
    }
  }

  async function openTeamPage(sportPath, teamId) {
    if (!teamId) return;
    if (state.view !== 'team') state.teamReturnView = state.view;
    switchView('team');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    teamHeroCard.innerHTML = '<div class="empty-state">A carregar página da equipa...</div>';
    teamBody.innerHTML = '';
    teamTabs.querySelectorAll('.filter-pill').forEach((b, i) => b.classList.toggle('active', i === 0));

    try {
      const t = await fetchTeamPageData(sportPath, teamId);
      state.activeTeam = t;
      const favActive = isFavTeam(t.id);
      teamHeroCard.innerHTML = `
        <div class="team-hero-accent" style="background:${t.color}"></div>
        <div class="team-hero-main">
          ${t.logo ? `<img src="${t.logo}" alt="${t.name}" class="team-hero-logo" />` : ''}
          <div class="team-hero-info">
            <span class="team-hero-league">${t.leagueName}</span>
            <h1 class="team-hero-name">${t.name}</h1>
            <div class="team-hero-meta">
              ${t.standingSummary ? `<span class="standings-badge">${t.standingSummary}</span>` : ''}
              ${t.record ? `<span class="count-pill">Registo: ${t.record}</span>` : ''}
              <button type="button" class="team-fav-btn ${favActive ? 'active' : ''}" id="teamFavToggleBtn">
                ${favActive ? '★ Equipa Favorita' : '☆ Seguir Equipa (Alertas)'}
              </button>
            </div>
          </div>
        </div>`;
      const teamFavBtn = document.getElementById('teamFavToggleBtn');
      if (teamFavBtn) {
        teamFavBtn.addEventListener('click', async () => {
          await toggleFavTeam(t);
          const nowFav = isFavTeam(t.id);
          teamFavBtn.classList.toggle('active', nowFav);
          teamFavBtn.textContent = nowFav ? '★ Equipa Favorita' : '☆ Seguir Equipa (Alertas)';
        });
      }
      await renderTeamTab('upcoming');
    } catch (err) {
      teamHeroCard.innerHTML = `<div class="empty-state">Erro ao carregar equipa: ${err.message}</div>`;
    }
  }

  if (teamBackBtn) {
    teamBackBtn.addEventListener('click', () => switchView(state.teamReturnView || 'scores'));
  }
  if (teamTabs) {
    teamTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      teamTabs.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderTeamTab(btn.dataset.teamTab);
    });
  }
  if (teamBody) {
    teamBody.addEventListener('click', (e) => {
      const watchBtn = e.target.closest('.fs-watch-btn, .fs-tv-badge');
      if (watchBtn) {
        e.stopPropagation();
        openChannelInPlayer(watchBtn.dataset.watchCh);
        switchView('player');
        return;
      }
      const teamLink = e.target.closest('.fs-team-link');
      if (teamLink && teamLink.dataset.teamId) {
        e.stopPropagation();
        openTeamPage(teamLink.dataset.teamPath, teamLink.dataset.teamId);
        return;
      }
      const row = e.target.closest('.fs-match-row');
      if (row) openMatchModal(row.dataset.path, row.dataset.eventId);
    });
  }
  if (standingsBody) {
    standingsBody.addEventListener('click', (e) => {
      const teamLink = e.target.closest('.fs-team-link');
      if (teamLink && teamLink.dataset.teamId) {
        openTeamPage(teamLink.dataset.teamPath, teamLink.dataset.teamId);
      }
    });
  }
  if (matchModalScoreboard) {
    matchModalScoreboard.addEventListener('click', (e) => {
      const teamLink = e.target.closest('.fs-team-link');
      if (teamLink && teamLink.dataset.teamId) {
        matchModal.classList.add('hidden');
        openTeamPage(teamLink.dataset.teamPath, teamLink.dataset.teamId);
      }
    });
  }
  if (matchModalBody) {
    matchModalBody.addEventListener('click', (e) => {
      const teamLink = e.target.closest('.fs-team-link');
      if (teamLink && teamLink.dataset.teamId) {
        matchModal.classList.add('hidden');
        openTeamPage(teamLink.dataset.teamPath, teamLink.dataset.teamId);
      }
    });
  }

  async function sha256Hex(str) {
    if (window.crypto?.subtle) {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return str;
  }

  function collectUserData() {
    return {
      profile: state.profile,
      favTeams: state.favTeams,
      favMatches: state.favMatches,
      favorites: state.favorites,
      reminders: state.reminders,
      vidyProgress: loadJsonStorage('guitv_vidy_progress', {})
    };
  }

  function applyUserData(ud) {
    if (!ud || typeof ud !== 'object') return;
    if (ud.profile) {
      state.profile = ud.profile;
      localStorage.setItem('guitv_profile', JSON.stringify(state.profile));
    }
    if (Array.isArray(ud.favTeams)) {
      state.favTeams = ud.favTeams;
      localStorage.setItem('guitv_fav_teams', JSON.stringify(state.favTeams));
    }
    if (Array.isArray(ud.favMatches)) {
      state.favMatches = ud.favMatches;
      localStorage.setItem('guitv_fav_matches', JSON.stringify(state.favMatches));
    }
    if (Array.isArray(ud.favorites)) {
      state.favorites = ud.favorites;
      localStorage.setItem('guitv_favorites', JSON.stringify(state.favorites));
    }
    if (Array.isArray(ud.reminders)) {
      state.reminders = ud.reminders;
      localStorage.setItem('guitv_reminders', JSON.stringify(state.reminders));
    }
    if (ud.vidyProgress && typeof ud.vidyProgress === 'object') {
      const merged = { ...loadJsonStorage('guitv_vidy_progress', {}), ...ud.vidyProgress };
      localStorage.setItem('guitv_vidy_progress', JSON.stringify(merged));
      if (typeof moviesState !== 'undefined') {
        moviesState.progress = merged;
        if (state.view === 'movies') renderMoviesCatalogView();
      }
    }
    if (scoresLeagueSelect && state.profile?.defaultLeague && Array.from(scoresLeagueSelect.options).some((o) => o.value === state.profile.defaultLeague)) {
      scoresLeagueSelect.value = state.profile.defaultLeague;
    }
    syncProfileNavBtn();
    renderChannels();
    renderHome();
  }

  async function syncAccountData() {
    if (!state.authUser) return;
    const userData = collectUserData();
    const localAccs = loadJsonStorage('guitv_local_accounts', {});
    if (localAccs[state.authUser]) {
      localAccs[state.authUser].userData = userData;
      localStorage.setItem('guitv_local_accounts', JSON.stringify(localAccs));
    }
    if (state.authToken && state.authToken !== 'local' && (/^https?:$/.test(window.location.protocol) || Boolean(API_BASE))) {
      try {
        await fetch(apiUrl('/api/auth/sync'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`
          },
          body: JSON.stringify({ userData })
        });
      } catch {}
    }
  }

  const RESERVED_USERNAMES = new Set(['admin', 'root', 'support', 'suporte', 'guitv', 'system', 'mod', 'moderador']);

  function validateRegistrationRules(username, password, confirmPassword, displayName) {
    const rules = {
      nameLen: displayName.length >= 2 && displayName.length <= 28,
      userChars: /^[a-z0-9][a-z0-9._-]{1,18}[a-z0-9]$/.test(username) && !RESERVED_USERNAMES.has(username),
      passLen: password.length >= 6 && password.length <= 64 && !/\s/.test(password),
      passMix: /[a-zA-Z]/.test(password) && /[0-9]/.test(password) && password.toLowerCase() !== username,
      passMatch: password.length > 0 && password === confirmPassword
    };
    let error = null;
    if (!rules.nameLen) error = 'O nome deve ter entre 2 e 28 caracteres.';
    else if (username.length < 3 || username.length > 20) error = 'O utilizador deve ter entre 3 e 20 caracteres.';
    else if (RESERVED_USERNAMES.has(username)) error = 'Este nome de utilizador está reservado.';
    else if (!/^[a-z0-9][a-z0-9._-]{1,18}[a-z0-9]$/.test(username)) error = 'Utilizador: apenas letras, números, ".", "_" ou "-" (sem espaços).';
    else if (password.length < 6 || password.length > 64) error = 'A palavra-passe deve ter entre 6 e 64 caracteres.';
    else if (/\s/.test(password)) error = 'A palavra-passe não pode conter espaços.';
    else if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) error = 'A palavra-passe deve incluir pelo menos 1 letra e 1 número.';
    else if (password.toLowerCase() === username) error = 'A palavra-passe não pode ser igual ao utilizador.';
    else if (!rules.passMatch) error = 'As palavras-passe não coincidem.';
    return { rules, error };
  }

  async function handleAuthSubmit(mode, usernameRaw, password, displayNameRaw, confirmPassword = '') {
    const username = usernameRaw.trim().toLowerCase();
    const displayName = (displayNameRaw || '').trim();
    if (mode === 'register') {
      const { error } = validateRegistrationRules(username, password, confirmPassword, displayName);
      if (error) {
        showToast(error);
        return;
      }
    } else if (username.length < 3 || password.length < 4) {
      showToast('Utilizador e palavra-passe inválidos.');
      return;
    }

    let handledByServer = false;
    if (/^https?:$/.test(window.location.protocol) || Boolean(API_BASE)) {
      try {
        const endpoint = apiUrl(mode === 'register' ? '/api/auth/register' : '/api/auth/login');
        const payload = mode === 'register'
          ? { username, password, name: displayName, userData: collectUserData() }
          : { username, password };
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (!res.ok) {
            showToast(data.error || 'Erro na autenticação.');
            return;
          }
          handledByServer = true;
          state.authUser = data.username;
          state.authToken = data.token;
          localStorage.setItem('guitv_auth_user', state.authUser);
          localStorage.setItem('guitv_auth_token', state.authToken);
          applyUserData(data.userData);
          showToast(mode === 'register' ? `Conta @${state.authUser} criada!` : `Bem-vindo de volta, @${state.authUser}!`);
          renderProfile();
          return;
        }
      } catch {}
    }

    if (!handledByServer) {
      const localAccs = loadJsonStorage('guitv_local_accounts', {});
      const passHash = await sha256Hex(`${username}:${password}`);
      if (mode === 'register') {
        if (localAccs[username]) {
          showToast('Este utilizador já existe neste dispositivo.');
          return;
        }
        const userData = collectUserData();
        userData.profile = { ...userData.profile, name: displayName || username };
        localAccs[username] = { passHash, userData };
        localStorage.setItem('guitv_local_accounts', JSON.stringify(localAccs));
        state.authUser = username;
        state.authToken = 'local';
        localStorage.setItem('guitv_auth_user', username);
        localStorage.setItem('guitv_auth_token', 'local');
        applyUserData(userData);
        showToast(`Conta local @${username} criada!`);
      } else {
        const acc = localAccs[username];
        if (!acc || acc.passHash !== passHash) {
          showToast('Utilizador ou palavra-passe inválidos.');
          return;
        }
        state.authUser = username;
        state.authToken = 'local';
        localStorage.setItem('guitv_auth_user', username);
        localStorage.setItem('guitv_auth_token', 'local');
        applyUserData(acc.userData);
        showToast(`Bem-vindo, @${username}!`);
      }
      renderProfile();
    }
  }

  function logoutAccount() {
    state.authUser = '';
    state.authToken = '';
    state.editingProfile = false;
    localStorage.removeItem('guitv_auth_user');
    localStorage.removeItem('guitv_auth_token');
    syncProfileNavBtn();
    showToast('Sessão terminada.');
    renderProfile();
  }

  function syncProfileNavBtn() {
    if (!profileBtn) return;
    const p = state.profile || {};
    const label = state.authUser
      ? p.name && p.name !== 'O Meu Perfil'
        ? p.name
        : `@${state.authUser}`
      : 'Entrar';
    const icon = p.avatarUrl ? `<img src="${p.avatarUrl}" alt="" class="profile-nav-img" />` : `${state.authUser ? p.avatar || '👤' : '🔑'} `;
    profileBtn.innerHTML = `${icon}<span>${label}</span>`;
  }

  // Profile View (Conta, Equipas Favoritas, Jogos Favoritos, Canais & Lembretes + Edição)
  async function renderProfile() {
    if (!profileHero || !profileGrid) return;
    const p = state.profile || {};
    const avatarHtml = p.avatarUrl
      ? `<img src="${p.avatarUrl}" alt="Avatar" class="profile-avatar-img" />`
      : `<span>${p.avatar || '👤'}</span>`;

    const avatarChoices = ['👤', '⚽', '🏆', '🦁', '🦅', '🐉', '🔥', '⚡', '🎮', '📺'];

    const authCardHtml = !state.authUser
      ? `
      <div class="profile-auth-box">
        <div class="profile-auth-tabs">
          <button type="button" class="filter-pill ${state.authMode === 'login' ? 'active' : ''}" data-auth-mode="login">Iniciar Sessão</button>
          <button type="button" class="filter-pill ${state.authMode === 'register' ? 'active' : ''}" data-auth-mode="register">Criar Conta</button>
        </div>
        <form class="profile-auth-form" id="profileAuthForm">
          ${state.authMode === 'register' ? '<input type="text" id="authNameInput" placeholder="O teu nome (2–28 chars)" minlength="2" maxlength="28" autocomplete="name" required />' : ''}
          <input type="text" id="authUserInput" placeholder="Utilizador (3–20 chars, ex.: gui.pt)" minlength="3" maxlength="20" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="username" required />
          <input type="password" id="authPassInput" placeholder="${state.authMode === 'register' ? 'Palavra-passe (mín. 6, letra + número)' : 'Palavra-passe'}" minlength="${state.authMode === 'register' ? '6' : '4'}" maxlength="64" autocomplete="${state.authMode === 'register' ? 'new-password' : 'current-password'}" required />
          ${state.authMode === 'register' ? '<input type="password" id="authPassConfirmInput" placeholder="Confirmar palavra-passe" minlength="6" maxlength="64" autocomplete="new-password" required />' : ''}
          <button type="submit" class="btn-primary-sm">${state.authMode === 'register' ? 'Registar Conta' : 'Entrar'}</button>
        </form>
        ${state.authMode === 'register' ? `
        <div class="auth-rules-list" id="authRulesList">
          <span class="auth-rule-item" data-rule="nameLen">• Nome: 2–28 chars</span>
          <span class="auth-rule-item" data-rule="userChars">• Utilizador: 3–20 (a-z, 0-9, . _ -)</span>
          <span class="auth-rule-item" data-rule="passLen">• Passe: mín. 6 chars (sem espaços)</span>
          <span class="auth-rule-item" data-rule="passMix">• 1 letra + 1 número (≠ utilizador)</span>
          <span class="auth-rule-item" data-rule="passMatch">• Confirmação igual</span>
        </div>` : ''}
      </div>`
      : '';

    profileHero.innerHTML = state.editingProfile
      ? `
      <form class="profile-edit-form" id="profileEditForm">
        <div class="profile-edit-head">
          <h2>Editar Perfil</h2>
          <div class="profile-edit-actions">
            <button type="button" class="btn-ghost btn-sm" id="profileCancelEditBtn">Cancelar</button>
            <button type="submit" class="btn-primary-sm" id="profileSaveBtn">Guardar</button>
          </div>
        </div>
        <div class="profile-edit-grid">
          <label class="profile-field">
            <span>Nome</span>
            <input type="text" id="profNameInput" maxlength="28" value="${(p.name || '').replace(/"/g, '&quot;')}" placeholder="O teu nome" />
          </label>
          <label class="profile-field">
            <span>Bio / Clube</span>
            <input type="text" id="profBioInput" maxlength="50" value="${(p.bio || '').replace(/"/g, '&quot;')}" placeholder="Ex.: Adepto de futebol" />
          </label>
          <label class="profile-field">
            <span>URL de Foto (opcional)</span>
            <input type="url" id="profAvatarUrlInput" value="${(p.avatarUrl || '').replace(/"/g, '&quot;')}" placeholder="https://..." />
          </label>
          <label class="profile-field">
            <span>Competição Favorita (Resultados)</span>
            <select id="profLeagueInput" class="league-select">
              <option value="all">Todas as Ligas Principais</option>
              <option value="soccer/por.1">Liga Portugal Betclic</option>
              <option value="soccer/eng.1">Premier League</option>
              <option value="soccer/esp.1">La Liga</option>
              <option value="soccer/ita.1">Serie A</option>
              <option value="soccer/ger.1">Bundesliga</option>
              <option value="soccer/fra.1">Ligue 1</option>
              <option value="soccer/uefa.champions">Champions League</option>
              <option value="basketball/nba">NBA</option>
            </select>
          </label>
        </div>
        <div class="profile-avatar-picker">
          <span>Avatar:</span>
          ${avatarChoices
            .map(
              (em) =>
                `<button type="button" class="profile-emoji-btn ${(p.avatar || '👤') === em ? 'active' : ''}" data-emoji="${em}">${em}</button>`
            )
            .join('')}
        </div>
      </form>`
      : `
      <div class="profile-hero-left">
        <div class="profile-avatar">${avatarHtml}</div>
        <div>
          <h1 class="profile-title">${p.name || 'O Meu Perfil'} ${state.authUser ? `<span class="count-pill">@${state.authUser}</span>` : ''}</h1>
          ${p.bio ? `<p class="profile-bio">${p.bio}</p>` : ''}
          <p class="profile-sub">${state.favTeams.length} equipa(s) • ${state.favMatches.length} jogo(s) • ${state.favorites.length} canal(is) favoritos</p>
        </div>
      </div>
      <div class="profile-hero-actions">
        <button type="button" class="btn-ghost btn-sm" id="profileEditToggleBtn">✏️ Editar Perfil</button>
        <button type="button" class="btn-ghost btn-sm ${state.alertsEnabled ? 'active' : ''}" id="profileAlertsToggleBtn">
          ${state.alertsEnabled ? '🔔 Alertas ON' : '🔔 Alertas OFF'}
        </button>
        <button type="button" class="btn-ghost btn-sm" id="profileTestSoundBtn">🔊 Testar Som</button>
        ${state.authUser ? '<button type="button" class="btn-ghost btn-sm" id="profileLogoutBtn">Sair</button>' : ''}
      </div>
      ${authCardHtml}`;

    if (state.editingProfile) {
      const form = document.getElementById('profileEditForm');
      const leagueIn = document.getElementById('profLeagueInput');
      if (leagueIn) leagueIn.value = p.defaultLeague || 'all';
      let chosenEmoji = p.avatar || '👤';
      form?.querySelectorAll('.profile-emoji-btn').forEach((b) => {
        b.addEventListener('click', () => {
          chosenEmoji = b.dataset.emoji;
          form.querySelectorAll('.profile-emoji-btn').forEach((x) => x.classList.toggle('active', x === b));
        });
      });
      document.getElementById('profileCancelEditBtn')?.addEventListener('click', () => {
        state.editingProfile = false;
        renderProfile();
      });
      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const newName = (document.getElementById('profNameInput')?.value || '').trim() || 'O Meu Perfil';
        const newBio = (document.getElementById('profBioInput')?.value || '').trim();
        const newUrl = (document.getElementById('profAvatarUrlInput')?.value || '').trim();
        const newLeague = leagueIn?.value || 'all';
        state.profile = {
          name: newName,
          bio: newBio,
          avatar: chosenEmoji,
          avatarUrl: newUrl,
          defaultLeague: newLeague
        };
        localStorage.setItem('guitv_profile', JSON.stringify(state.profile));
        if (scoresLeagueSelect && Array.from(scoresLeagueSelect.options).some((o) => o.value === newLeague)) {
          scoresLeagueSelect.value = newLeague;
        }
        state.editingProfile = false;
        syncProfileNavBtn();
        syncAccountData();
        showToast('Perfil guardado!');
        renderProfile();
      });
    } else {
      document.getElementById('profileEditToggleBtn')?.addEventListener('click', () => {
        state.editingProfile = true;
        renderProfile();
      });
      document.getElementById('profileLogoutBtn')?.addEventListener('click', logoutAccount);
      profileHero.querySelectorAll('[data-auth-mode]').forEach((b) => {
        b.addEventListener('click', () => {
          state.authMode = b.dataset.authMode;
          renderProfile();
        });
      });
      const updateRulesUI = () => {
        const rulesEl = document.getElementById('authRulesList');
        if (!rulesEl) return;
        const u = (document.getElementById('authUserInput')?.value || '').trim().toLowerCase();
        const pw = document.getElementById('authPassInput')?.value || '';
        const cpw = document.getElementById('authPassConfirmInput')?.value || '';
        const nm = (document.getElementById('authNameInput')?.value || '').trim();
        const hasAny = u.length > 0 || pw.length > 0 || cpw.length > 0 || nm.length > 0;
        const { rules } = validateRegistrationRules(u, pw, cpw, nm);
        rulesEl.querySelectorAll('[data-rule]').forEach((el) => {
          const ok = Boolean(rules[el.dataset.rule]);
          el.classList.toggle('is-valid', ok);
          el.classList.toggle('is-invalid', hasAny && !ok);
        });
      };
      ['authNameInput', 'authUserInput', 'authPassInput', 'authPassConfirmInput'].forEach((id) => {
        document.getElementById(id)?.addEventListener('input', updateRulesUI);
      });
      document.getElementById('profileAuthForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const u = document.getElementById('authUserInput')?.value || '';
        const pw = document.getElementById('authPassInput')?.value || '';
        const cpw = document.getElementById('authPassConfirmInput')?.value || '';
        const nm = document.getElementById('authNameInput')?.value || '';
        handleAuthSubmit(state.authMode, u, pw, nm, cpw);
      });
    }

    const pAlertsBtn = document.getElementById('profileAlertsToggleBtn');
    if (pAlertsBtn) {
      pAlertsBtn.addEventListener('click', async () => {
        state.alertsEnabled = !state.alertsEnabled;
        localStorage.setItem('guitv_score_alerts', JSON.stringify(state.alertsEnabled));
        if (scoresAlertsBtn) {
          scoresAlertsBtn.classList.toggle('active', state.alertsEnabled);
          scoresAlertsBtn.textContent = state.alertsEnabled ? '🔔 Alertas ON' : '🔔 Alertas';
        }
        if (state.alertsEnabled) {
          playGoalSound();
          if ('Notification' in window && Notification.permission === 'default') {
            try { await Notification.requestPermission(); } catch {}
          }
        }
        renderProfile();
      });
    }
    const pSoundBtn = document.getElementById('profileTestSoundBtn');
    if (pSoundBtn) {
      pSoundBtn.addEventListener('click', () => {
        playGoalSound();
        showToast('🔊 Som de alerta de golo testado!');
      });
    }

    const favTeamsHtml = state.favTeams.length
      ? `<div class="profile-teams-list">${state.favTeams
          .map(
            (t) => `
          <div class="profile-item-row">
            <button type="button" class="profile-item-main fs-team-link" data-team-id="${t.id}" data-team-path="${t.path}">
              ${t.logo ? `<img src="${t.logo}" alt="" class="profile-item-logo" />` : '<span class="profile-item-logo-ph">⚽</span>'}
              <span>${t.name}</span>
            </button>
            <button type="button" class="profile-remove-btn" data-remove-team="${t.id}" title="Remover equipa">✕</button>
          </div>`
          )
          .join('')}</div>`
      : `<div class="empty-state">Ainda não segues nenhuma equipa.<br><button type="button" class="btn-ghost btn-sm" id="profileGoScoresBtn" style="margin-top:10px">Explorar Equipas nos Resultados</button></div>`;

    const favChannels = state.favorites.map((id) => CHANNELS.find((c) => c.id === id)).filter(Boolean);
    const favChannelsHtml = favChannels.length
      ? `<div class="profile-channels-list">${favChannels
          .map((ch) => {
            const { current } = getChannelGuide(ch);
            return `
          <div class="profile-item-row">
            <button type="button" class="profile-item-main" data-open-ch="${ch.id}">
              <span class="channel-badge" style="background:${ch.color}">${ch.short}</span>
              <span class="profile-ch-text">
                <strong>${ch.name}</strong>
                <small>${current?.title || 'Emissão em direto'}</small>
              </span>
            </button>
            <button type="button" class="profile-remove-btn" data-remove-ch="${ch.id}" title="Remover canal">✕</button>
          </div>`;
          })
          .join('')}</div>`
      : '<div class="empty-state">Sem canais favoritos. Clica na estrela ☆ junto a um canal no Player.</div>';

    // Jogos seguidos (carrega scores de hoje se ainda vazio e houver favoritos)
    if (!state.scoresEvents.length && (state.favMatches.length || state.favTeams.length)) {
      try {
        const todayStr = toEspnDate(new Date().toISOString().slice(0, 10));
        const paths = new Set([...MAIN_SCORE_LEAGUES.slice(0, 4), ...state.favTeams.map((t) => t.path).filter(Boolean)]);
        const res = await Promise.allSettled([...paths].map((p) => fetchLeagueScores(p, todayStr)));
        const evs = [];
        res.forEach((r) => {
          if (r.status === 'fulfilled' && Array.isArray(r.value?.events)) evs.push(...r.value.events);
        });
        state.scoresEvents = evs;
      } catch {}
    }

    const favGames = (state.scoresEvents || []).filter(
      (ev) => state.favMatches.includes(ev.id) || isFavTeam(ev.home.id) || isFavTeam(ev.away.id)
    );
    const favGamesHtml = favGames.length
      ? `<div class="profile-games-list">${favGames
          .map((ev) => {
            const isLive = ev.state === 'in';
            const isPre = ev.state === 'pre';
            return `
          <div class="profile-game-row ${isLive ? 'is-live' : ''}" data-event-id="${ev.id}" data-path="${ev.path}">
            <span class="profile-game-status ${isLive ? 'live' : ''}">${isLive ? `🔴 ${ev.clock || 'VIVO'}` : isPre ? (ev.date ? formatTime(new Date(ev.date).getTime()) : '-') : ev.detail || 'FIM'}</span>
            <span class="profile-game-teams">${ev.home.name} <strong>${isPre ? 'vs' : `${ev.home.score} - ${ev.away.score}`}</strong> ${ev.away.name}</span>
          </div>`;
          })
          .join('')}</div>`
      : `<div class="empty-state">${state.favMatches.length || state.favTeams.length ? 'Sem jogos de hoje para os teus favoritos.' : 'Marca jogos com ☆ nos Resultados para os veres aqui.'}</div>`;

    const remindersHtml = state.reminders.length
      ? `<div class="profile-reminders-list">${state.reminders
          .map(
            (rem) => `
          <div class="profile-item-row">
            <div class="profile-item-main">
              <span class="channel-badge" style="background:#334155">${rem.channelName || 'TV'}</span>
              <span class="profile-ch-text">
                <strong>${rem.title}</strong>
                <small>${rem.startMs ? formatTime(rem.startMs) : ''}</small>
              </span>
            </div>
            <button type="button" class="profile-remove-btn" data-remove-rem="${rem.key}" title="Remover lembrete">✕</button>
          </div>`
          )
          .join('')}</div>`
      : '<div class="empty-state">Sem lembretes de programação guardados.</div>';

    profileGrid.innerHTML = `
      <section class="home-panel">
        <h2 class="home-section-title">★ Equipas Favoritas</h2>
        ${favTeamsHtml}
      </section>
      <section class="home-panel">
        <h2 class="home-section-title">⚽ Jogos Favoritos (Hoje)</h2>
        ${favGamesHtml}
      </section>
      <section class="home-panel">
        <h2 class="home-section-title">📺 Canais Favoritos</h2>
        ${favChannelsHtml}
      </section>
      <section class="home-panel">
        <h2 class="home-section-title">⏰ Lembretes</h2>
        ${remindersHtml}
      </section>`;
  }

  if (profileBtn) {
    profileBtn.addEventListener('click', () => switchView('profile'));
  }

  if (profileGrid) {
    profileGrid.addEventListener('click', (e) => {
      const goScores = e.target.closest('#profileGoScoresBtn');
      if (goScores) {
        switchView('scores');
        return;
      }
      const remTeam = e.target.closest('[data-remove-team]');
      if (remTeam) {
        const id = remTeam.dataset.removeTeam;
        state.favTeams = state.favTeams.filter((t) => String(t.id) !== String(id));
        localStorage.setItem('guitv_fav_teams', JSON.stringify(state.favTeams));
        renderProfile();
        return;
      }
      const remCh = e.target.closest('[data-remove-ch]');
      if (remCh) {
        toggleFavorite(remCh.dataset.removeCh);
        renderProfile();
        return;
      }
      const remBtn = e.target.closest('[data-remove-rem]');
      if (remBtn) {
        state.reminders = state.reminders.filter((r) => r.key !== remBtn.dataset.removeRem);
        localStorage.setItem('guitv_reminders', JSON.stringify(state.reminders));
        renderProfile();
        return;
      }
      const openCh = e.target.closest('[data-open-ch]');
      if (openCh) {
        openChannelInPlayer(openCh.dataset.openCh);
        switchView('player');
        return;
      }
      const teamLink = e.target.closest('.fs-team-link');
      if (teamLink && teamLink.dataset.teamId) {
        openTeamPage(teamLink.dataset.teamPath, teamLink.dataset.teamId);
        return;
      }
      const gameRow = e.target.closest('.profile-game-row');
      if (gameRow) {
        openMatchModal(gameRow.dataset.path, gameRow.dataset.eventId);
      }
    });
  }

  scoresLeagueSelect.addEventListener('change', () => loadScores(scoresLeagueSelect.value));
  refreshScoresBtn.addEventListener('click', () => loadScores(scoresLeagueSelect.value));

  setInterval(() => {
    if (state.view === 'scores') {
      loadScores(scoresLeagueSelect.value, true);
    } else {
      pollFavoriteTeamsBackground();
    }
    if (state.view === 'team' && state.activeTeam) {
      const hasLive = (state.activeTeam.upcoming || []).some((e) => e.state === 'in');
      if (hasLive) {
        fetchTeamPageData(state.activeTeam.path, state.activeTeam.id)
          .then((fresh) => {
            if (state.view === 'team' && state.activeTeam?.id === fresh.id) {
              state.activeTeam = fresh;
              if (state.activeTeamTab === 'upcoming' || state.activeTeamTab === 'results') {
                renderTeamTab(state.activeTeamTab);
              }
            }
          })
          .catch(() => {});
      }
    }
    if (state.view === 'player') {
      checkChannelHealth(getChannel(state.channelId), false);
    }
  }, 45000);

  // =========================================================
  // Movies & Series View (Catalog + Vidy.st Embed Player)
  // =========================================================
  const moviesModeTabs = document.getElementById('moviesModeTabs');
  const moviesSearchForm = document.getElementById('moviesSearchForm');
  const moviesSearchInput = document.getElementById('moviesSearchInput');
  const moviesClearSearchBtn = document.getElementById('moviesClearSearchBtn');
  const moviesGenreSelect = document.getElementById('moviesGenreSelect');
  const moviesPlayerStage = document.getElementById('moviesPlayerStage');
  const moviesPlayerTitle = document.getElementById('moviesPlayerTitle');
  const moviesPlayerInfo = document.getElementById('moviesPlayerInfo');
  const moviesOpenExternalBtn = document.getElementById('moviesOpenExternalBtn');
  const moviesClosePlayerBtn = document.getElementById('moviesClosePlayerBtn');
  const moviesSeriesControls = document.getElementById('moviesSeriesControls');
  const moviesSeasonSelect = document.getElementById('moviesSeasonSelect');
  const moviesEpisodeSelect = document.getElementById('moviesEpisodeSelect');
  const moviesNextEpBtn = document.getElementById('moviesNextEpBtn');
  const moviesPlayerFrameWrap = document.getElementById('moviesPlayerFrameWrap');
  const moviesPlayerDesc = document.getElementById('moviesPlayerDesc');
  const moviesHeroBanner = document.getElementById('moviesHeroBanner');
  const moviesRowsContainer = document.getElementById('moviesRowsContainer');
  const moviesGrid = document.getElementById('moviesGrid');

  const CINEMETA_BASE = 'https://v3-cinemeta.strem.io';
  const VIDY_BASE = 'https://vidy.st/pt';
  const moviesState = {
    initialized: false,
    mode: 'movie',
    query: '',
    genre: 'all',
    movies: [],
    series: [],
    searchItems: [],
    activeMeta: null,
    activeSeason: 1,
    activeEpisode: 1,
    seriesSeasons: new Map(),
    progress: loadJsonStorage('guitv_vidy_progress', {}),
    lastSyncAt: 0
  };

  function vidyProgressKey(type, tmdbId, season = 1, episode = 1) {
    return type === 'series' ? `tv:${tmdbId}:${season}:${episode}` : `movie:${tmdbId}`;
  }

  function formatVidyTime(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m} min`;
    return `${s}s`;
  }

  function getProgressPct(entry) {
    const cur = Number(entry?.currentTime) || 0;
    const dur = Number(entry?.duration) || 0;
    if (dur > 0) return Math.max(4, Math.min(100, Math.round((cur / dur) * 100)));
    return cur > 10 ? 22 : 6;
  }

  function getSortedContinueEntries() {
    return Object.entries(moviesState.progress || {})
      .map(([key, val]) => ({ ...val, _key: key }))
      .filter((e) => e && e.moviedb_id)
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  function saveVidyProgressEntry(meta, season, episode, currentTime, duration = 0, forceSync = false) {
    if (!meta?.moviedb_id) return;
    const key = vidyProgressKey(meta.type, meta.moviedb_id, season, episode);
    const prev = moviesState.progress[key] || {};
    moviesState.progress[key] = {
      imdb_id: meta.imdb_id || meta.id || prev.imdb_id || '',
      moviedb_id: meta.moviedb_id,
      type: meta.type,
      name: meta.name || prev.name || 'Sem título',
      poster: meta.poster || prev.poster || '',
      background: meta.background || prev.background || meta.poster || prev.poster || '',
      year: meta.year || meta.releaseInfo || prev.year || '',
      imdbRating: meta.imdbRating || prev.imdbRating || '',
      description: meta.description || prev.description || '',
      season,
      episode,
      currentTime: Math.max(0, Number(currentTime) || 0),
      duration: Math.max(0, Number(duration) || prev.duration || 0),
      updatedAt: Date.now()
    };
    localStorage.setItem('guitv_vidy_progress', JSON.stringify(moviesState.progress));
    if (forceSync || Date.now() - moviesState.lastSyncAt > 15000) {
      moviesState.lastSyncAt = Date.now();
      syncAccountData();
    }
  }

  function removeContinueEntry(key) {
    if (!key || !moviesState.progress[key]) return;
    delete moviesState.progress[key];
    localStorage.setItem('guitv_vidy_progress', JSON.stringify(moviesState.progress));
    syncAccountData();
    renderMoviesCatalogView();
    showToast('Removido de Continuar a Ver');
  }

  function buildVidyEmbedUrl(type, tmdbId, season = 1, episode = 1, progressSec = 0) {
    const params = new URLSearchParams({ color: 'E11D48', autoplay: 'true' });
    if (progressSec > 10) params.set('progress', String(Math.floor(progressSec)));
    if (type === 'series') {
      params.set('nextEpisode', 'true');
      params.set('episodeSelector', 'true');
      params.set('autoplayNextEpisode', 'true');
      return `${VIDY_BASE}/tv/${encodeURIComponent(tmdbId)}/${season}/${episode}?${params.toString()}`;
    }
    return `${VIDY_BASE}/movie/${encodeURIComponent(tmdbId)}?${params.toString()}`;
  }

  function renderVidyIframe() {
    const meta = moviesState.activeMeta;
    if (!meta || !meta.moviedb_id || !moviesPlayerFrameWrap) return;
    const key = vidyProgressKey(meta.type, meta.moviedb_id, moviesState.activeSeason, moviesState.activeEpisode);
    const existing = moviesState.progress[key];
    const savedSec = existing?.currentTime || 0;
    const src = buildVidyEmbedUrl(meta.type, meta.moviedb_id, moviesState.activeSeason, moviesState.activeEpisode, savedSec);

    moviesPlayerFrameWrap.innerHTML = `<iframe src="${src}" width="100%" height="100%" frameborder="0" allowfullscreen allow="encrypted-media; autoplay *; fullscreen *"></iframe>`;
    if (moviesOpenExternalBtn) moviesOpenExternalBtn.href = src;
    saveVidyProgressEntry(meta, moviesState.activeSeason, moviesState.activeEpisode, savedSec, existing?.duration || 0, true);
    renderMoviesCatalogView();
  }

  function populateSeriesControls() {
    const meta = moviesState.activeMeta;
    if (!meta || meta.type !== 'series') {
      moviesSeriesControls?.classList.add('hidden');
      return;
    }
    const seasonsMap = moviesState.seriesSeasons;
    const seasonNums = Array.from(seasonsMap.keys()).sort((a, b) => a - b);
    if (!seasonNums.length) {
      moviesSeriesControls?.classList.add('hidden');
      return;
    }
    moviesSeriesControls?.classList.remove('hidden');
    if (!seasonsMap.has(moviesState.activeSeason)) moviesState.activeSeason = seasonNums[0];

    moviesSeasonSelect.innerHTML = seasonNums
      .map((s) => `<option value="${s}" ${s === moviesState.activeSeason ? 'selected' : ''}>Temporada ${s}</option>`)
      .join('');

    const eps = seasonsMap.get(moviesState.activeSeason) || [];
    if (!eps.some((ep) => ep.episode === moviesState.activeEpisode)) {
      moviesState.activeEpisode = eps[0]?.episode || 1;
    }
    moviesEpisodeSelect.innerHTML = eps
      .map((ep) => `<option value="${ep.episode}" ${ep.episode === moviesState.activeEpisode ? 'selected' : ''}>E${ep.episode} · ${(ep.name || `Episódio ${ep.episode}`).replace(/</g, '&lt;')}</option>`)
      .join('');
  }

  async function openMovieInVidy(item, overrideSeason = null, overrideEpisode = null) {
    if (!moviesPlayerStage) return;
    moviesPlayerStage.classList.remove('hidden');
    moviesPlayerTitle.textContent = item.name || 'A carregar...';
    moviesPlayerInfo.textContent = 'A obter detalhes e ID TMDB...';
    moviesPlayerDesc.textContent = item.description || '';
    moviesPlayerFrameWrap.innerHTML = '<div class="scores-loading">A carregar player Vidy...</div>';
    moviesSeriesControls?.classList.add('hidden');
    moviesPlayerStage.scrollIntoView({ behavior: 'smooth', block: 'start' });

    let meta = item;
    if (!meta.moviedb_id || meta.type === 'series') {
      try {
        const res = await fetch(`${CINEMETA_BASE}/meta/${meta.type}/${encodeURIComponent(meta.imdb_id || meta.id)}.json`);
        if (res.ok) {
          const data = await res.json();
          if (data?.meta) meta = { ...meta, ...data.meta };
        }
      } catch {}
    }

    if (!meta.moviedb_id) {
      moviesPlayerInfo.textContent = 'TMDB ID indisponível para este título.';
      moviesPlayerFrameWrap.innerHTML = '<div class="scores-empty">Não foi possível encontrar o ID TMDB deste título para reproduzir no Vidy.</div>';
      return;
    }

    moviesState.activeMeta = meta;
    moviesState.seriesSeasons = new Map();
    if (meta.type === 'series' && Array.isArray(meta.videos)) {
      for (const v of meta.videos) {
        const s = Number(v.season);
        const e = Number(v.episode || v.number);
        if (!s || s < 1 || !e) continue;
        if (!moviesState.seriesSeasons.has(s)) moviesState.seriesSeasons.set(s, []);
        moviesState.seriesSeasons.get(s).push({ season: s, episode: e, name: v.name || `Episódio ${e}` });
      }
      moviesState.seriesSeasons.forEach((arr) => arr.sort((a, b) => a.episode - b.episode));
      moviesState.activeSeason = overrideSeason || 1;
      moviesState.activeEpisode = overrideEpisode || 1;
      populateSeriesControls();
    }

    const parts = [
      meta.type === 'series' ? 'Série' : 'Filme',
      meta.year || meta.releaseInfo || '',
      meta.imdbRating ? `⭐ ${meta.imdbRating}` : '',
      meta.runtime || ''
    ].filter(Boolean);
    moviesPlayerInfo.textContent = parts.join(' • ');
    moviesPlayerDesc.textContent = meta.description || '';
    renderVidyIframe();
  }

  function renderMoviePosterCard(m, extraClass = '') {
    const poster = m.poster || '';
    const rating = m.imdbRating ? `<span class="movie-badge-rating">⭐ ${m.imdbRating}</span>` : '';
    const typeLabel = m.type === 'series' ? 'Série' : 'Filme';
    const uid = `${m.type}:${m.imdb_id || m.id || m.moviedb_id}`;
    return `
      <button type="button" class="movie-card ${extraClass}" data-movie-uid="${uid}">
        <div class="movie-poster-wrap">
          ${poster ? `<img src="${poster}" alt="${(m.name || '').replace(/"/g, '&quot;')}" loading="lazy" />` : ''}
          <span class="movie-badge-type">${typeLabel}</span>
          ${rating}
        </div>
        <div class="movie-card-body">
          <div class="movie-card-title">${(m.name || 'Sem título').replace(/</g, '&lt;')}</div>
          <div class="movie-card-sub">${m.year || m.releaseInfo || ''}</div>
        </div>
      </button>`;
  }

  function renderContinueCard(entry, extraClass = 'movie-card--continue') {
    const thumb = entry.background || entry.poster || '';
    const pct = getProgressPct(entry);
    const epTag = entry.type === 'series' ? `S${entry.season}:E${entry.episode}` : 'Filme';
    const remaining = entry.duration > entry.currentTime ? ` • Faltam ${formatVidyTime(entry.duration - entry.currentTime)}` : (entry.currentTime > 0 ? ` • ${formatVidyTime(entry.currentTime)}` : '');
    return `
      <div class="movie-card ${extraClass}" data-continue-key="${entry._key}" role="button" tabindex="0">
        <button type="button" class="movie-continue-remove" data-remove-continue="${entry._key}" title="Remover de Continuar a Ver" aria-label="Remover">✕</button>
        <div class="movie-continue-thumb">
          ${thumb ? `<img src="${thumb}" alt="" loading="lazy" />` : ''}
          <span class="movie-badge-type">${epTag}</span>
          <div class="movie-continue-play"><span class="movie-continue-play-circle">▶</span></div>
          <div class="movie-progress-track"><div class="movie-progress-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="movie-card-body">
          <div class="movie-card-title">${(entry.name || 'Sem título').replace(/</g, '&lt;')}</div>
          <div class="movie-card-sub">${epTag}${remaining}</div>
        </div>
      </div>`;
  }

  function bindContinueCardEvents(container, entriesMap) {
    container.querySelectorAll('[data-remove-continue]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        removeContinueEntry(btn.dataset.removeContinue);
      });
    });
    container.querySelectorAll('[data-continue-key]').forEach((card) => {
      const openIt = () => {
        const entry = entriesMap.get(card.dataset.continueKey);
        if (entry) openMovieInVidy(entry, entry.season || 1, entry.episode || 1);
      };
      card.addEventListener('click', openIt);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openIt();
        }
      });
    });
  }

  function renderMoviesHero(continueEntries) {
    if (!moviesHeroBanner) return;
    const isBrowsingHome = !moviesState.query.trim() && moviesState.genre === 'all' && moviesState.mode !== 'continue';
    if (!isBrowsingHome) {
      moviesHeroBanner.classList.add('hidden');
      return;
    }

    const latestContinue = continueEntries[0];
    const featured = latestContinue || moviesState.movies[0] || moviesState.series[0];
    if (!featured) {
      moviesHeroBanner.classList.add('hidden');
      return;
    }

    const isResume = Boolean(latestContinue);
    const bgUrl = featured.background || featured.poster || '';
    const pct = isResume ? getProgressPct(featured) : 0;
    const epLabel = featured.type === 'series' && isResume ? `S${featured.season}:E${featured.episode}` : (featured.type === 'series' ? 'Série' : 'Filme');
    const metaParts = [
      epLabel,
      featured.year || featured.releaseInfo || '',
      featured.imdbRating ? `⭐ ${featured.imdbRating}` : '',
      isResume && featured.currentTime > 0 ? `Visto: ${formatVidyTime(featured.currentTime)}` : ''
    ].filter(Boolean);

    moviesHeroBanner.style.backgroundImage = bgUrl ? `url('${bgUrl}')` : 'none';
    moviesHeroBanner.classList.remove('hidden');
    moviesHeroBanner.innerHTML = `
      <div class="movies-hero-overlay"></div>
      <div class="movies-hero-content">
        <span class="movies-hero-badge">${isResume ? '▶ CONTINUAR A VER' : '🔥 EM DESTAQUE'}</span>
        <h3 class="movies-hero-title">${(featured.name || 'Sem título').replace(/</g, '&lt;')}</h3>
        <div class="movies-hero-meta">${metaParts.map((p) => `<span>${p}</span>`).join('')}</div>
        ${featured.description ? `<p class="movies-hero-desc">${featured.description.replace(/</g, '&lt;')}</p>` : ''}
        ${isResume ? `<div class="movies-hero-progress"><span style="width:${pct}%"></span></div>` : ''}
        <div class="movies-hero-actions">
          <button type="button" class="btn-primary" id="moviesHeroPlayBtn">▶ ${isResume ? 'Retomar Agora' : 'Ver Agora'}</button>
        </div>
      </div>`;

    document.getElementById('moviesHeroPlayBtn')?.addEventListener('click', () => {
      openMovieInVidy(featured, featured.season || 1, featured.episode || 1);
    });
  }

  function renderMoviesCatalogView() {
    if (!moviesGrid || !moviesRowsContainer) return;
    const continueEntries = getSortedContinueEntries();
    const continueMap = new Map(continueEntries.map((e) => [e._key, e]));
    const allCatalogMap = new Map();
    [...moviesState.movies, ...moviesState.series, ...moviesState.searchItems].forEach((m) => {
      allCatalogMap.set(`${m.type}:${m.imdb_id || m.id || m.moviedb_id}`, m);
    });

    renderMoviesHero(continueEntries);

    // Filtered / Search / Continue-only grid mode
    const hasSearch = Boolean(moviesState.query.trim());
    const hasGenre = moviesState.genre !== 'all';
    if (moviesState.mode === 'continue') {
      moviesRowsContainer.classList.add('hidden');
      moviesGrid.classList.remove('hidden');
      if (!continueEntries.length) {
        moviesGrid.innerHTML = '<div class="scores-empty">Ainda não tens histórico em Continuar a Ver. Abre qualquer filme ou série para guardar o teu progresso!</div>';
        return;
      }
      moviesGrid.innerHTML = continueEntries.map((e) => renderContinueCard(e, '')).join('');
      bindContinueCardEvents(moviesGrid, continueMap);
      return;
    }

    if (hasSearch || hasGenre) {
      moviesRowsContainer.classList.add('hidden');
      moviesGrid.classList.remove('hidden');
      const pool = hasSearch
        ? moviesState.searchItems
        : (moviesState.mode === 'series' ? moviesState.series : moviesState.movies);
      const filtered = pool.filter((m) => {
        if (!hasGenre) return true;
        const g = m.genre || m.genres || [];
        return Array.isArray(g) && g.some((x) => String(x).toLowerCase() === moviesState.genre.toLowerCase());
      });
      if (!filtered.length) {
        moviesGrid.innerHTML = '<div class="scores-empty">Nenhum título encontrado para esta pesquisa ou género.</div>';
        return;
      }
      moviesGrid.innerHTML = filtered.map((m) => renderMoviePosterCard(m)).join('');
      moviesGrid.querySelectorAll('[data-movie-uid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = allCatalogMap.get(btn.dataset.movieUid);
          if (item) openMovieInVidy(item);
        });
      });
      return;
    }

    // Netflix-style Horizontal Rows mode
    moviesGrid.classList.add('hidden');
    moviesRowsContainer.classList.remove('hidden');

    const rows = [];
    if (continueEntries.length) {
      rows.push({
        id: 'continue',
        title: '▶ Continuar a Ver',
        isContinue: true,
        items: continueEntries
      });
    }

    const primaryPool = moviesState.mode === 'series' ? moviesState.series : moviesState.movies;
    const secondaryPool = moviesState.mode === 'series' ? moviesState.movies : moviesState.series;

    if (primaryPool.length) {
      rows.push({
        id: 'primary',
        title: moviesState.mode === 'series' ? '📺 Séries Populares' : '🔥 Filmes Populares',
        items: primaryPool.slice(0, 20)
      });
    }
    if (secondaryPool.length) {
      rows.push({
        id: 'secondary',
        title: moviesState.mode === 'series' ? '🎬 Filmes em Alta' : '📺 Séries em Alta',
        items: secondaryPool.slice(0, 20)
      });
    }

    const combinedPool = [...primaryPool, ...secondaryPool];
    const genreGroups = [
      { id: 'action', title: '💥 Ação & Aventura', match: ['Action', 'Adventure'] },
      { id: 'drama', title: '🎭 Drama & Crime', match: ['Drama', 'Crime'] },
      { id: 'comedy', title: '😂 Comédia & Animação', match: ['Comedy', 'Animation'] },
      { id: 'scifi', title: '🚀 Ficção Científica & Thriller', match: ['Sci-Fi', 'Thriller', 'Horror'] }
    ];
    for (const grp of genreGroups) {
      const matched = combinedPool.filter((m) => {
        const g = m.genre || m.genres || [];
        return Array.isArray(g) && g.some((x) => grp.match.includes(x));
      }).slice(0, 18);
      if (matched.length >= 4) {
        rows.push({ id: grp.id, title: grp.title, items: matched });
      }
    }

    moviesRowsContainer.innerHTML = rows
      .map((row) => `
        <div class="movies-row">
          <div class="movies-row-head">
            <h3 class="movies-row-title">${row.title}</h3>
            <div class="movies-row-arrows">
              <button type="button" class="btn-ghost btn-sm" data-row-scroll="${row.id}" data-dir="-1" aria-label="Anterior">◀</button>
              <button type="button" class="btn-ghost btn-sm" data-row-scroll="${row.id}" data-dir="1" aria-label="Seguinte">▶</button>
            </div>
          </div>
          <div class="movies-row-track" id="moviesTrack-${row.id}">
            ${row.isContinue
              ? row.items.map((e) => renderContinueCard(e, 'movie-card--continue')).join('')
              : row.items.map((m) => renderMoviePosterCard(m, 'movie-card--row')).join('')}
          </div>
        </div>`)
      .join('');

    bindContinueCardEvents(moviesRowsContainer, continueMap);
    moviesRowsContainer.querySelectorAll('[data-movie-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = allCatalogMap.get(btn.dataset.movieUid);
        if (item) openMovieInVidy(item);
      });
    });
    moviesRowsContainer.querySelectorAll('[data-row-scroll]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const track = document.getElementById(`moviesTrack-${btn.dataset.rowScroll}`);
        if (track) track.scrollBy({ left: Number(btn.dataset.dir) * 520, behavior: 'smooth' });
      });
    });
  }

  async function loadMoviesCatalog() {
    if (!moviesRowsContainer || !moviesGrid) return;
    if (moviesState.mode === 'continue') {
      renderMoviesCatalogView();
      return;
    }

    const q = moviesState.query.trim();
    if (q) {
      moviesRowsContainer.classList.add('hidden');
      moviesGrid.classList.remove('hidden');
      moviesGrid.innerHTML = '<div class="scores-loading">A pesquisar títulos...</div>';
      try {
        const [mRes, sRes] = await Promise.all([
          fetch(`${CINEMETA_BASE}/catalog/movie/top/search=${encodeURIComponent(q)}.json`).then((r) => (r.ok ? r.json() : { metas: [] })).catch(() => ({ metas: [] })),
          fetch(`${CINEMETA_BASE}/catalog/series/top/search=${encodeURIComponent(q)}.json`).then((r) => (r.ok ? r.json() : { metas: [] })).catch(() => ({ metas: [] }))
        ]);
        moviesState.searchItems = [...(mRes.metas || []), ...(sRes.metas || [])];
        renderMoviesCatalogView();
      } catch {
        moviesGrid.innerHTML = '<div class="scores-empty">Erro ao pesquisar catálogo.</div>';
      }
      return;
    }

    if (!moviesState.movies.length || !moviesState.series.length) {
      moviesRowsContainer.innerHTML = '<div class="scores-loading">A carregar catálogo estilo Netflix...</div>';
      try {
        const [mRes, sRes] = await Promise.all([
          fetch(`${CINEMETA_BASE}/catalog/movie/top.json`).then((r) => (r.ok ? r.json() : { metas: [] })).catch(() => ({ metas: [] })),
          fetch(`${CINEMETA_BASE}/catalog/series/top.json`).then((r) => (r.ok ? r.json() : { metas: [] })).catch(() => ({ metas: [] }))
        ]);
        moviesState.movies = Array.isArray(mRes.metas) ? mRes.metas : [];
        moviesState.series = Array.isArray(sRes.metas) ? sRes.metas : [];
      } catch {}
    }
    renderMoviesCatalogView();
  }

  function initMoviesView() {
    if (moviesState.initialized) return;
    moviesState.initialized = true;

    moviesModeTabs?.querySelectorAll('[data-movies-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        moviesState.mode = btn.dataset.moviesMode;
        moviesModeTabs.querySelectorAll('[data-movies-mode]').forEach((b) => b.classList.toggle('active', b === btn));
        loadMoviesCatalog();
      });
    });

    moviesSearchForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      moviesState.query = moviesSearchInput?.value || '';
      moviesClearSearchBtn?.classList.toggle('hidden', !moviesState.query.trim());
      if (moviesState.mode === 'continue') {
        moviesState.mode = 'movie';
        moviesModeTabs?.querySelectorAll('[data-movies-mode]').forEach((b) => b.classList.toggle('active', b.dataset.moviesMode === 'movie'));
      }
      loadMoviesCatalog();
    });

    moviesClearSearchBtn?.addEventListener('click', () => {
      if (moviesSearchInput) moviesSearchInput.value = '';
      moviesState.query = '';
      moviesState.searchItems = [];
      moviesClearSearchBtn.classList.add('hidden');
      loadMoviesCatalog();
    });

    moviesGenreSelect?.addEventListener('change', () => {
      moviesState.genre = moviesGenreSelect.value;
      renderMoviesCatalogView();
    });

    moviesClosePlayerBtn?.addEventListener('click', () => {
      moviesPlayerStage?.classList.add('hidden');
      if (moviesPlayerFrameWrap) moviesPlayerFrameWrap.innerHTML = '';
      renderMoviesCatalogView();
    });

    moviesSeasonSelect?.addEventListener('change', () => {
      moviesState.activeSeason = Number(moviesSeasonSelect.value) || 1;
      const eps = moviesState.seriesSeasons.get(moviesState.activeSeason) || [];
      moviesState.activeEpisode = eps[0]?.episode || 1;
      populateSeriesControls();
      renderVidyIframe();
    });

    moviesEpisodeSelect?.addEventListener('change', () => {
      moviesState.activeEpisode = Number(moviesEpisodeSelect.value) || 1;
      renderVidyIframe();
    });

    moviesNextEpBtn?.addEventListener('click', () => {
      const eps = moviesState.seriesSeasons.get(moviesState.activeSeason) || [];
      const idx = eps.findIndex((ep) => ep.episode === moviesState.activeEpisode);
      if (idx >= 0 && idx + 1 < eps.length) {
        moviesState.activeEpisode = eps[idx + 1].episode;
      } else {
        const nextSeason = moviesState.activeSeason + 1;
        if (moviesState.seriesSeasons.has(nextSeason)) {
          moviesState.activeSeason = nextSeason;
          moviesState.activeEpisode = (moviesState.seriesSeasons.get(nextSeason) || [])[0]?.episode || 1;
        } else {
          showToast('Já estás no último episódio disponível.');
          return;
        }
      }
      populateSeriesControls();
      renderVidyIframe();
    });

    window.addEventListener('message', (event) => {
      if (typeof event.data !== 'string' || !String(event.origin || '').includes('vidy.st')) return;
      try {
        const payload = JSON.parse(event.data);
        if ((payload.event === 'timeupdate' || payload.event === 'pause' || payload.event === 'ended') && moviesState.activeMeta?.moviedb_id) {
          const meta = moviesState.activeMeta;
          const forceSync = payload.event === 'pause' || payload.event === 'ended';
          saveVidyProgressEntry(meta, moviesState.activeSeason, moviesState.activeEpisode, payload.currentTime, payload.duration, forceSync);
        }
      } catch {}
    });

    loadMoviesCatalog();
  }

  const hashId = window.location.hash.replace('#', '');
  if (hashId && CHANNELS.some((c) => c.id === hashId)) {
    state.channelId = hashId;
    state.view = 'player';
  }

  if (scoresLeagueSelect && state.profile?.defaultLeague && Array.from(scoresLeagueSelect.options).some((o) => o.value === state.profile.defaultLeague)) {
    scoresLeagueSelect.value = state.profile.defaultLeague;
  }
  syncProfileNavBtn();
  updatePlayer();
  renderHome();
  switchView(state.view);
  loadRealEpg();
})();
