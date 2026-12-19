// Catálogo Portugal verificado (apenas players e streams disponíveis)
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
      { label: 'Opção 2', type: 'iframe', url: 'https://dlstreams.pk/stream/stream-49.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://dlstreams.pk/watch/stream-49.php' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlstreams.pk/plus/stream-49.php' },
      { label: 'Opção 5', type: 'iframe', url: 'https://dlstreams.pk/player/stream-49.php' },
      { label: 'Opção 6', type: 'iframe', url: 'https://dlstreams.pk/hub/stream-49.php' },
      { label: 'Opção 7', type: 'iframe', url: 'https://sportsoonline.click/channels/pt/sporttv1.php' },
      { label: 'Opção 8', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/sporttv1.php' },
      { label: 'Opção 9', type: 'iframe', url: 'https://v2.rdembed.sbs/sporttv' },
      { label: 'Opção 10', type: 'iframe', url: 'https://tvdesporto.live/play.php?canal=sporttv&height=400&width=600' }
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
      { label: 'Opção 2', type: 'iframe', url: 'https://dlstreams.pk/stream/stream-74.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://dlstreams.pk/watch/stream-74.php' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlstreams.pk/plus/stream-74.php' },
      { label: 'Opção 5', type: 'iframe', url: 'https://dlstreams.pk/player/stream-74.php' },
      { label: 'Opção 6', type: 'iframe', url: 'https://dlstreams.pk/hub/stream-74.php' },
      { label: 'Opção 7', type: 'iframe', url: 'https://sportsoonline.click/channels/pt/sporttv2.php' },
      { label: 'Opção 8', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/sporttv2.php' },
      { label: 'Opção 9', type: 'iframe', url: 'https://v2.rdembed.sbs/sporttv2' },
      { label: 'Opção 10', type: 'iframe', url: 'https://tvdesporto.live/play.php?canal=sporttv2&height=400&width=600' }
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
      { label: 'Opção 2', type: 'iframe', url: 'https://dlstreams.pk/stream/stream-454.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://dlstreams.pk/watch/stream-454.php' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlstreams.pk/plus/stream-454.php' },
      { label: 'Opção 5', type: 'iframe', url: 'https://dlstreams.pk/player/stream-454.php' },
      { label: 'Opção 6', type: 'iframe', url: 'https://dlstreams.pk/hub/stream-454.php' },
      { label: 'Opção 7', type: 'iframe', url: 'https://sportsoonline.click/channels/pt/sporttv3.php' },
      { label: 'Opção 8', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/sporttv3.php' },
      { label: 'Opção 9', type: 'iframe', url: 'https://v2.rdembed.sbs/sporttv3' },
      { label: 'Opção 10', type: 'iframe', url: 'https://tvdesporto.live/play.php?canal=sporttv3&height=400&width=600' }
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
      { label: 'Opção 2', type: 'iframe', url: 'https://dlstreams.pk/stream/stream-289.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://dlstreams.pk/watch/stream-289.php' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlstreams.pk/plus/stream-289.php' },
      { label: 'Opção 5', type: 'iframe', url: 'https://dlstreams.pk/player/stream-289.php' },
      { label: 'Opção 6', type: 'iframe', url: 'https://dlstreams.pk/hub/stream-289.php' },
      { label: 'Opção 7', type: 'iframe', url: 'https://sportsoonline.click/channels/pt/sporttv4.php' },
      { label: 'Opção 8', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/sporttv4.php' },
      { label: 'Opção 9', type: 'iframe', url: 'https://v2.rdembed.sbs/sporttv4' },
      { label: 'Opção 10', type: 'iframe', url: 'https://tvdesporto.live/play.php?canal=sporttv4&height=400&width=600' }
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
      { label: 'Opção 2', type: 'iframe', url: 'https://dlstreams.pk/stream/stream-290.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://dlstreams.pk/watch/stream-290.php' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlstreams.pk/plus/stream-290.php' },
      { label: 'Opção 5', type: 'iframe', url: 'https://dlstreams.pk/player/stream-290.php' },
      { label: 'Opção 6', type: 'iframe', url: 'https://dlstreams.pk/hub/stream-290.php' },
      { label: 'Opção 7', type: 'iframe', url: 'https://sportsoonline.click/channels/pt/sporttv5.php' },
      { label: 'Opção 8', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/sporttv5.php' },
      { label: 'Opção 9', type: 'iframe', url: 'https://v2.rdembed.sbs/sporttv5' },
      { label: 'Opção 10', type: 'iframe', url: 'https://tvdesporto.live/play.php?canal=sporttv5&height=400&width=600' }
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
      { label: 'Opção 2', type: 'iframe', url: 'https://dlstreams.pk/stream/stream-291.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://dlstreams.pk/watch/stream-291.php' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlstreams.pk/plus/stream-291.php' },
      { label: 'Opção 5', type: 'iframe', url: 'https://dlstreams.pk/player/stream-291.php' },
      { label: 'Opção 6', type: 'iframe', url: 'https://dlstreams.pk/hub/stream-291.php' },
      { label: 'Opção 7', type: 'iframe', url: 'https://v2.rdembed.sbs/sporttv6' }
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
      { label: 'Opção 1', type: 'iframe', url: 'https://wideiptv.top/player/BTV1' },
      { label: 'Opção 2', type: 'iframe', url: 'https://sportsoonline.click/channels/pt/btv.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/btv.php' }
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
      { label: 'Opção 1', type: 'iframe', url: 'https://wideiptv.top/player/sporting' }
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
      { label: 'Opção 2', type: 'iframe', url: 'https://dlstreams.pk/stream/stream-455.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://dlstreams.pk/watch/stream-455.php' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlstreams.pk/plus/stream-455.php' },
      { label: 'Opção 5', type: 'iframe', url: 'https://dlstreams.pk/player/stream-455.php' },
      { label: 'Opção 6', type: 'iframe', url: 'https://dlstreams.pk/hub/stream-455.php' },
      { label: 'Opção 7', type: 'iframe', url: 'https://sportsoonline.click/channels/pt/eleven1.php' },
      { label: 'Opção 8', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/eleven1.php' },
      { label: 'Opção 9', type: 'iframe', url: 'https://v2.rdembed.sbs/dazn' },
      { label: 'Opção 10', type: 'iframe', url: 'https://meteflix.pro/channel/dazn-854' }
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
      { label: 'Opção 2', type: 'iframe', url: 'https://dlstreams.pk/stream/stream-456.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://dlstreams.pk/watch/stream-456.php' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlstreams.pk/plus/stream-456.php' },
      { label: 'Opção 5', type: 'iframe', url: 'https://dlstreams.pk/player/stream-456.php' },
      { label: 'Opção 6', type: 'iframe', url: 'https://dlstreams.pk/hub/stream-456.php' },
      { label: 'Opção 7', type: 'iframe', url: 'https://sportsoonline.click/channels/pt/eleven2.php' },
      { label: 'Opção 8', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/eleven2.php' },
      { label: 'Opção 9', type: 'iframe', url: 'https://v2.rdembed.sbs/dazn2' }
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
      { label: 'Opção 2', type: 'iframe', url: 'https://dlstreams.pk/stream/stream-457.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://dlstreams.pk/watch/stream-457.php' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlstreams.pk/plus/stream-457.php' },
      { label: 'Opção 5', type: 'iframe', url: 'https://dlstreams.pk/player/stream-457.php' },
      { label: 'Opção 6', type: 'iframe', url: 'https://dlstreams.pk/hub/stream-457.php' },
      { label: 'Opção 7', type: 'iframe', url: 'https://sportsoonline.click/channels/pt/eleven3.php' },
      { label: 'Opção 8', type: 'iframe', url: 'https://w6.sportsonliine.click/channels/pt/eleven3.php' },
      { label: 'Opção 9', type: 'iframe', url: 'https://v2.rdembed.sbs/dazn3' }
    ]
  },
  {
    id: 'dazn4',
    epgId: 'DAZN.4.pt',
    short: 'DAZN 4',
    name: 'DAZN 4',
    category: 'sports',
    color: '#1e293b',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://dlstreams.pk/stream/stream-458.php' },
      { label: 'Opção 2', type: 'iframe', url: 'https://dlstreams.pk/watch/stream-458.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://dlstreams.pk/plus/stream-458.php' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlstreams.pk/player/stream-458.php' },
      { label: 'Opção 5', type: 'iframe', url: 'https://dlstreams.pk/hub/stream-458.php' }
    ]
  },
  {
    id: 'dazn5',
    epgId: 'DAZN.5.pt',
    short: 'DAZN 5',
    name: 'DAZN 5',
    category: 'sports',
    color: '#334155',
    options: [
      { label: 'Opção 1', type: 'iframe', url: 'https://dlstreams.pk/stream/stream-459.php' },
      { label: 'Opção 2', type: 'iframe', url: 'https://dlstreams.pk/watch/stream-459.php' },
      { label: 'Opção 3', type: 'iframe', url: 'https://dlstreams.pk/plus/stream-459.php' },
      { label: 'Opção 4', type: 'iframe', url: 'https://dlstreams.pk/player/stream-459.php' },
      { label: 'Opção 5', type: 'iframe', url: 'https://dlstreams.pk/hub/stream-459.php' }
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
      { label: 'Opção 3', type: 'iframe', url: 'https://tvdesporto.live/play.php?canal=canal11&height=400&width=600' },
      { label: 'Opção 4 (Direto)', type: 'hls', url: 'https://dy4isoelz3s0x.cloudfront.net/0_hd.m3u8' }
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
      { label: 'Opção 1 (Direto)', type: 'hls', url: 'https://pull-live-156-1.global.ssl.fastly.net/pc5865dc25400thmb-ea6bf03b14fa318f7133/smil:pc1-jhrgyuoqe5865db-68tkgb14fa318f7133f03.smil/playlist.m3u8' },
      { label: 'Opção 2', type: 'iframe', url: 'https://v2.rdembed.sbs/portocanal' },
      { label: 'Opção 3 (Direto 2)', type: 'hls', url: 'https://pull-live-156-1.global.ssl.fastly.net/pc5865dc25400thmb-ea6bf03b14fa318f7133/pc1-jhrgyuoqe5865db-68tkgb14fa318f7133f03.smil/playlist.m3u8' }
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
      { label: 'Opção 2 (M3UPT)', type: 'hls', url: 'https://raw.githubusercontent.com/LITUATUI/M3UPT/main/M3U/TVI.m3u8' }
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
      { label: 'Opção 2 (M3UPT)', type: 'hls', url: 'https://raw.githubusercontent.com/LITUATUI/M3UPT/main/M3U/TVI_Reality.m3u8' }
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
      { label: 'Opção 1 (Direto)', type: 'hls', url: 'https://raw.githubusercontent.com/thomraider12/canaistvpt/main/m3u8s/vmaistvi.m3u8' },
      { label: 'Opção 2 (M3UPT)', type: 'hls', url: 'https://raw.githubusercontent.com/LITUATUI/M3UPT/main/M3U/Vmais_TVI.m3u8' }
    ]
  },
  {
    id: 'fifa-plus',
    epgId: '',
    short: 'FIFA+',
    name: 'FIFA+ Português',
    category: 'sports',
    color: '#0f766e',
    options: [
      { label: 'Opção 1 (Direto)', type: 'hls', url: 'https://e3be9ac5.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctYnJfRklGQVBsdXNQb3J0dWd1ZXNlX0hMUw/playlist.m3u8' },
      { label: 'Opção 2 (Rakuten)', type: 'hls', url: 'https://f7ccf7fc.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLXB0X0ZJRkFQbHVzUG9ydHVndWVzZV9ITFM/playlist.m3u8' }
    ]
  },
  {
    id: 'cnn-portugal',
    epgId: 'CNN.Portugal.HD.pt',
    short: 'CNN PT',
    name: 'CNN Portugal',
    category: 'general',
    color: '#b91c1c',
    options: [
      { label: 'Opção 1 (Direto)', type: 'hls', url: 'https://raw.githubusercontent.com/LITUATUI/M3UPT/main/M3U/CNN_Portugal.m3u8' },
      { label: 'Opção 2 (Backup)', type: 'hls', url: 'https://github.com/thomraider12/canaistvpt/raw/main/m3u8s/cnnpt.m3u8' }
    ]
  },
  {
    id: 'euronews-pt',
    epgId: 'Euronews.pt',
    short: 'EURO',
    name: 'Euronews PT',
    category: 'general',
    color: '#0369a1',
    options: [
      { label: 'Opção 1 (Direto)', type: 'hls', url: 'https://6e52fb8b.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmxheHhUVi1ldV9FdXJvbmV3c1BvcnR1Z3Vlc19ITFM/playlist.m3u8' },
      { label: 'Opção 2 (Backup)', type: 'hls', url: 'https://jmp2.uk/plu-619e6614c9d9650007a2b171.m3u8' }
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
      { label: 'Opção 1 (Direto)', type: 'hls', url: 'https://streaming-live.rtp.pt/liverepeater/smil:rtp1HD.smil/playlist.m3u8' }
    ]
  }
];
