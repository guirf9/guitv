// Catálogo Portugal extraído de piratetv-onl-portugal-catalog.md
// Cada canal inclui o `epgId` real para carregar a programação em direto via /api/epg
const CHANNELS = [
  {
    id: 'sport-tv',
    epgId: 'SPORT.TV1.HD.pt',
    short: 'SPTV 1',
    name: 'Sport TV 1',
    category: 'sports',
    color: '#0284c7',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://wideiptv.top/player/SPT1' },
      { label: 'Opção 2', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/sporttv1.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://v2.rdembed.sbs/sporttv' },
      { label: 'Opção 4 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/sport-tv' }
    ]
  },
  {
    id: 'sport-tv-2',
    epgId: 'SPORT.TV2.HD.pt',
    short: 'SPTV 2',
    name: 'Sport TV 2',
    category: 'sports',
    color: '#0369a1',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://wideiptv.top/player/SPT2' },
      { label: 'Opção 2', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/sporttv2.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://v2.rdembed.sbs/sporttv2' },
      { label: 'Opção 4 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/sport-tv-2' }
    ]
  },
  {
    id: 'sport-tv-3',
    epgId: 'SPORT.TV3.HD.pt',
    short: 'SPTV 3',
    name: 'Sport TV 3',
    category: 'sports',
    color: '#0ea5e9',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://wideiptv.top/player/SPT3' },
      { label: 'Opção 2', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/sporttv3.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://v2.rdembed.sbs/sporttv3' },
      { label: 'Opção 4 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/sport-tv-3' }
    ]
  },
  {
    id: 'sport-tv-4',
    epgId: 'SPORT.TV4.HD.pt',
    short: 'SPTV 4',
    name: 'Sport TV 4',
    category: 'sports',
    color: '#0284c7',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://wideiptv.top/player/SPT4' },
      { label: 'Opção 2', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/sporttv4.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://v2.rdembed.sbs/sporttv4' },
      { label: 'Opção 4 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/sport-tv-4' }
    ]
  },
  {
    id: 'sport-tv-5',
    epgId: 'SPORT.TV5.HD.pt',
    short: 'SPTV 5',
    name: 'Sport TV 5',
    category: 'sports',
    color: '#0369a1',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://wideiptv.top/player/SPT5' },
      { label: 'Opção 2', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/sporttv5.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://v2.rdembed.sbs/sporttv5' },
      { label: 'Opção 4 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/sport-tv-5' }
    ]
  },
  {
    id: 'sport-tv-6',
    epgId: 'Sport.TV.6.HD.pt',
    short: 'SPTV 6',
    name: 'Sport TV 6',
    category: 'sports',
    color: '#0ea5e9',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://wideiptv.top/player/SPT6' },
      { label: 'Opção 2', type: 'iframe', url: 'https://v2.rdembed.sbs/sporttv6' },
      { label: 'Opção 3 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/sport-tv-6' }
    ]
  },
  {
    id: 'benfica-tv',
    epgId: 'BTV1.HD.pt',
    short: 'BTV',
    name: 'Benfica TV',
    category: 'sports',
    color: '#dc2626',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://dlhd.st/stream/stream-380.php' },
      { label: 'Opção 2', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/btv.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://wideiptv.top/player/BTV1' },
      { label: 'Opção 4 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/benfica-tv' }
    ]
  },
  {
    id: 'sporting-tv',
    epgId: 'Sporting.TV.HD.pt',
    short: 'SCP TV',
    name: 'Sporting TV',
    category: 'sports',
    color: '#15803d',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://wideiptv.top/player/sporting' },
      { label: 'Opção 2 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/sporting-tv' }
    ]
  },
  {
    id: 'dazn',
    epgId: 'DAZN.1.pt',
    short: 'DAZN 1',
    name: 'DAZN 1',
    category: 'sports',
    color: '#1e293b',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://wideiptv.top/player/ELEVEN1' },
      { label: 'Opção 2', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/eleven1.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://v2.rdembed.sbs/dazn' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlhd.st/stream/stream-455.php' }
    ]
  },
  {
    id: 'dazn2',
    epgId: 'DAZN.2.pt',
    short: 'DAZN 2',
    name: 'DAZN 2',
    category: 'sports',
    color: '#334155',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://wideiptv.top/player/ELEVEN2' },
      { label: 'Opção 2', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/eleven2.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://v2.rdembed.sbs/dazn2' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlhd.st/stream/stream-456.php' }
    ]
  },
  {
    id: 'dazn3',
    epgId: 'DAZN.3.pt',
    short: 'DAZN 3',
    name: 'DAZN 3',
    category: 'sports',
    color: '#475569',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://wideiptv.top/player/ELEVEN3' },
      { label: 'Opção 2', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/eleven3.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://v2.rdembed.sbs/dazn3' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlhd.st/stream/stream-457.php' }
    ]
  },
  {
    id: 'canal-11',
    epgId: 'Canal.11.HD.pt',
    short: 'C11',
    name: 'Canal 11',
    category: 'sports',
    color: '#b91c1c',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://wideiptv.top/player/Canal11' },
      { label: 'Opção 2', type: 'iframe', url: 'https://v2.rdembed.sbs/canal11' },
      { label: 'Opção 3', type: 'iframe', url: 'https://dlhd.st/stream/stream-540.php' }
    ]
  },
  {
    id: 'porto-canal',
    epgId: 'Porto.Canal.HD.pt',
    short: 'PORTO',
    name: 'Porto Canal',
    category: 'sports',
    color: '#1d4ed8',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://v2.rdembed.sbs/portocanal' },
      { label: 'Opção 2 (Direto)', type: 'hls', url: 'https://pull-live-156-1.global.ssl.fastly.net/pc5865dc25400thmb-ea6bf03b14fa318f7133/smil:pc1-jhrgyuoqe5865db-68tkgb14fa318f7133f03.smil/playlist.m3u8' },
      { label: 'Opção 3 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/porto-canal' }
    ]
  },
  {
    id: 'rtp1',
    epgId: 'RTP.1.HD.pt',
    short: 'RTP 1',
    name: 'RTP 1',
    category: 'general',
    color: '#2563eb',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://dlhd.st/stream/stream-719.php' },
      { label: 'Opção 2', type: 'iframe', url: 'https://wideiptv.top/player.php?stream=RTP1' },
      { label: 'Opção 3 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/rtp1' }
    ]
  },
  {
    id: 'rtp2',
    epgId: 'RTP.2.HD.pt',
    short: 'RTP 2',
    name: 'RTP 2',
    category: 'general',
    color: '#1d4ed8',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://dlhd.st/stream/stream-720.php' },
      { label: 'Opção 2', type: 'iframe', url: 'https://wideiptv.top/player.php?stream=RTP2' },
      { label: 'Opção 3 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/rtp2' }
    ]
  },
  {
    id: 'rtp3',
    epgId: 'RTP.Notícias.HD.pt',
    short: 'RTP 3',
    name: 'RTP 3',
    category: 'general',
    color: '#0369a1',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://dlhd.st/stream/stream-721.php' },
      { label: 'Opção 2 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/rtp3' }
    ]
  },
  {
    id: 'tvi',
    epgId: 'TVI.HD.pt',
    short: 'TVI',
    name: 'TVI',
    category: 'general',
    color: '#7c3aed',
    options: [
      { label: 'Opção 1 (Direto)', type: 'hls', url: 'https://raw.githubusercontent.com/thomraider12/canaistvpt/main/m3u8s/tvi.m3u8' },
      { label: 'Opção 2 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/tvi' }
    ]
  },
  {
    id: 'tvi-reality',
    epgId: 'TVI.Reality.HD.pt',
    short: 'TVI R',
    name: 'TVI Reality',
    category: 'general',
    color: '#6d28d9',
    options: [
      { label: 'Opção 1 (Direto)', type: 'hls', url: 'https://raw.githubusercontent.com/thomraider12/canaistvpt/main/m3u8s/tvireality.m3u8' },
      { label: 'Opção 2 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/tvi-reality' }
    ]
  },
  {
    id: 'vmais-tvi',
    epgId: 'V+TVI.pt',
    short: 'V+ TVI',
    name: 'V+ TVI',
    category: 'general',
    color: '#9333ea',
    options: [
      { label: 'Opção 1 (API Total)', type: 'iframe', url: 'https://apitotal.net/0112/tv001/vmais-tvi' }
    ]
  }
];
