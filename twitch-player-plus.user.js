// ==UserScript==
// @name         Twitch Player Plus
// @namespace    https://github.com/teich0psia/twitch-player-plus
// @version      0.4.2
// @description  Live rewind with synced chat and previews, latency pill with auto catch-up, and muted VOD audio recovery for the Twitch web player
// @description:ja    Twitch の配信を巻き戻せるシークバー（チャット同期・プレビュー付き）、遅延の表示と自動追いつき、ミュートされたアーカイブの音声復元
// @description:ko    Twitch 라이브 되감기(채팅 동기화 및 미리보기), 지연 시간 표시와 자동 따라잡기, 음소거된 다시보기 음성 복구
// @description:zh-CN 为 Twitch 网页播放器添加直播回看（聊天同步与预览）、延迟显示与自动追赶，以及录像静音片段的声音恢复
// @description:zh-TW 為 Twitch 網頁播放器加入直播倒帶（聊天同步與預覽）、延遲顯示與自動追趕，以及實況存檔靜音片段的聲音還原
// @description:es    Rebobinado de directos con chat sincronizado y vistas previas, indicador de latencia con ajuste automático y recuperación del audio silenciado en los VOD de Twitch
// @description:pt-BR Retroceder transmissões ao vivo com chat sincronizado e prévias, indicador de latência com ajuste automático e recuperação do áudio silenciado nos VODs da Twitch
// @description:fr    Retour en arrière sur les directs avec chat synchronisé et aperçus, indicateur de latence avec rattrapage automatique et récupération du son coupé des VOD Twitch
// @description:de    Zurückspulen in Livestreams mit synchronem Chat und Vorschau, Latenzanzeige mit automatischem Aufholen und Wiederherstellung stummgeschalteter VOD-Stellen auf Twitch
// @description:ru    Перемотка трансляций Twitch с синхронным чатом и превью, индикатор задержки с автоматической синхронизацией и восстановление заглушённого звука в записях
// @homepageURL  https://github.com/teich0psia/twitch-player-plus
// @supportURL   https://github.com/teich0psia/twitch-player-plus/issues
// @updateURL    https://raw.githubusercontent.com/teich0psia/twitch-player-plus/main/twitch-player-plus.user.js
// @downloadURL  https://raw.githubusercontent.com/teich0psia/twitch-player-plus/main/twitch-player-plus.user.js
// @license      MIT
// @match        https://www.twitch.tv/*
// @run-at       document-start
// @inject-into  page
// @grant        none
// @noframes
// ==/UserScript==

(() => {
  'use strict';

  const warn = (...args) => console.warn('[Player Plus]', ...args);
  const nativeFetch = window.fetch;

  // ─── Settings ─────────────────────────────────────────────────────────────

  const SETTINGS_KEY = 'player-plus';
  const settings = { autoCatchUp: true, chatSync: true, previews: true };
  try {
    Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY)));
  } catch (e) {
    warn('settings reset', e);
  }

  // ─── Languages ────────────────────────────────────────────────────────────

  const LANGUAGES = {
    en: {
      autoCatchUp: 'Catch up automatically when behind (0.97–1.03x)',
      chatSync: 'Keep chat in step with the video while rewound',
      previews: 'Show previews on the seek bar',
      behind: 'Behind the broadcaster. Click to catch up',
      rewound: 'Behind the broadcaster. Click to go back to live',
      adjusting: 'Adjusting speed',
      openSettings: 'Right-click for settings',
      backToLive: 'Back to live',
      synced: 'Synced to live',
      closest: 'Already as close as possible',
    },
    ja: {
      autoCatchUp: '遅れたら自動で追いつく（0.97〜1.03倍）',
      chatSync: '巻き戻し中のチャットを映像に合わせる',
      previews: 'シークバーに場面のプレビューを出す',
      behind: '実際の配信からの遅れ。クリックで追いつく',
      rewound: '実際の配信からの遅れ。クリックでライブに戻る',
      adjusting: '速度を自動調整中',
      openSettings: '右クリックで設定',
      backToLive: 'ライブに戻りました',
      synced: 'ライブに同期しました',
      closest: 'すでに最短です',
    },
    ko: {
      autoCatchUp: '지연되면 자동으로 따라잡기 (0.97~1.03배속)',
      chatSync: '되감기 중 채팅을 영상에 맞추기',
      previews: '탐색 바에 미리보기 표시',
      behind: '실제 방송과의 지연 시간. 클릭하면 따라잡습니다',
      rewound: '실제 방송과의 지연 시간. 클릭하면 라이브로 돌아갑니다',
      adjusting: '속도 자동 조절 중',
      openSettings: '우클릭하여 설정 열기',
      backToLive: '라이브로 돌아왔습니다',
      synced: '라이브와 동기화했습니다',
      closest: '이미 최소 지연입니다',
    },
    'zh-CN': {
      autoCatchUp: '落后时自动追赶（0.97–1.03 倍速）',
      chatSync: '回看时让聊天与画面同步',
      previews: '在进度条上显示预览',
      behind: '与实际直播的延迟。点击追赶',
      rewound: '与实际直播的延迟。点击返回直播',
      adjusting: '正在自动调整速度',
      openSettings: '右键点击打开设置',
      backToLive: '已返回直播',
      synced: '已与直播同步',
      closest: '延迟已是最低',
    },
    'zh-TW': {
      autoCatchUp: '落後時自動追趕（0.97–1.03 倍速）',
      chatSync: '倒帶時讓聊天與畫面同步',
      previews: '在進度列上顯示預覽',
      behind: '與實際直播的延遲。點擊即可追趕',
      rewound: '與實際直播的延遲。點擊即可返回直播',
      adjusting: '正在自動調整速度',
      openSettings: '按右鍵開啟設定',
      backToLive: '已返回直播',
      synced: '已與直播同步',
      closest: '延遲已是最低',
    },
    es: {
      autoCatchUp: 'Ponerse al día automáticamente si hay retraso (0,97–1,03x)',
      chatSync: 'Sincronizar el chat con el vídeo al rebobinar',
      previews: 'Mostrar vistas previas en la barra de progreso',
      behind: 'Retraso respecto al directo. Haz clic para ponerte al día',
      rewound: 'Retraso respecto al directo. Haz clic para volver al directo',
      adjusting: 'Ajustando la velocidad',
      openSettings: 'Clic derecho para abrir los ajustes',
      backToLive: 'De vuelta al directo',
      synced: 'Sincronizado con el directo',
      closest: 'Ya tienes el mínimo retraso',
    },
    pt: {
      autoCatchUp: 'Alcançar a transmissão automaticamente em caso de atraso (0,97–1,03x)',
      chatSync: 'Sincronizar o chat com o vídeo ao retroceder',
      previews: 'Mostrar prévias na barra de progresso',
      behind: 'Atraso em relação à transmissão. Clique para alcançar',
      rewound: 'Atraso em relação à transmissão. Clique para voltar ao vivo',
      adjusting: 'Ajustando a velocidade',
      openSettings: 'Clique com o botão direito para abrir as configurações',
      backToLive: 'De volta ao vivo',
      synced: 'Sincronizado com a transmissão',
      closest: 'O atraso já é o mínimo',
    },
    fr: {
      autoCatchUp: 'Rattraper automatiquement le retard (0,97–1,03x)',
      chatSync: 'Synchroniser le chat avec la vidéo lors du retour en arrière',
      previews: 'Afficher des aperçus sur la barre de lecture',
      behind: 'Retard sur le direct. Cliquez pour le rattraper',
      rewound: 'Retard sur le direct. Cliquez pour revenir au direct',
      adjusting: 'Ajustement de la vitesse',
      openSettings: 'Clic droit pour ouvrir les paramètres',
      backToLive: 'Retour au direct',
      synced: 'Synchronisé avec le direct',
      closest: 'Le retard est déjà minimal',
    },
    de: {
      autoCatchUp: 'Rückstand automatisch aufholen (0,97–1,03x)',
      chatSync: 'Chat beim Zurückspulen mit dem Video synchronisieren',
      previews: 'Vorschau auf der Suchleiste anzeigen',
      behind: 'Rückstand zum Livestream. Zum Aufholen klicken',
      rewound: 'Rückstand zum Livestream. Klicken, um live weiterzuschauen',
      adjusting: 'Geschwindigkeit wird angepasst',
      openSettings: 'Rechtsklick für Einstellungen',
      backToLive: 'Wieder live',
      synced: 'Mit dem Livestream synchronisiert',
      closest: 'Der Rückstand ist bereits minimal',
    },
    ru: {
      autoCatchUp: 'Автоматически догонять эфир при отставании (0,97–1,03x)',
      chatSync: 'Синхронизировать чат с видео при перемотке',
      previews: 'Показывать превью на шкале перемотки',
      behind: 'Отставание от эфира. Нажмите, чтобы догнать',
      rewound: 'Отставание от эфира. Нажмите, чтобы вернуться в эфир',
      adjusting: 'Скорость подстраивается',
      openSettings: 'Правый клик — настройки',
      backToLive: 'Вы снова в эфире',
      synced: 'Синхронизировано с эфиром',
      closest: 'Отставание уже минимальное',
    },
  };

  // Follows the language Twitch is set to
  function translate(key) {
    const lang = document.documentElement.lang || navigator.language;
    const chinese = /^zh/i.test(lang) && (/tw|hk|hant/i.test(lang) ? 'zh-TW' : 'zh-CN');
    return (LANGUAGES[chinese || lang.slice(0, 2).toLowerCase()] ?? LANGUAGES.en)[key];
  }

  // ─── Twitch data ──────────────────────────────────────────────────────────

  async function gql(query, variables) {
    const res = await nativeFetch.call(window, 'https://gql.twitch.tv/gql', {
      method: 'POST',
      headers: { 'Client-ID': 'kimne78kx3ncx6brgo4mv6wki5h1ko', 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables }),
    });
    return (await res.json()).data;
  }

  const folders = new Map(); // recording ID -> promise of its folder on the CDN, or null

  function recordingFolder(vodID) {
    if (!folders.has(vodID)) {
      const folder = gql('query($id:ID!){video(id:$id){seekPreviewsURL}}', { id: vodID })
        .then((data) => data?.video?.seekPreviewsURL?.split('/storyboards')[0] ?? null);
      folder.catch(() => folders.delete(vodID));
      folders.set(vodID, folder);
    }
    return folders.get(vodID);
  }

  // Twitch also records most streams of channels that publish no VOD, in a
  // folder named after the stream. It has no video ID, so the stream's ID
  // stands in for it; the worker resolves it through recordingFolder().
  const RECORDING_HOSTS = [
    'd1m7jfoe9zdc1j', 'd2nvs31859zcd8', 'd2vi6trrdongqn', 'd3fi1amfgojobc', 'd3stzm2eumvgb4', 'd3vd9lfkzbru3h', 'dgeft87wbj63p',
  ];
  const unlisted = new Map(); // stand-in ID -> its channel, as { id, login, displayName }

  async function findUnlistedRecording({ id, login, displayName, stream }) {
    const name = `${login}_${stream.id}_${Math.floor(Date.parse(stream.createdAt) / 1000)}`;
    const sha1 = new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(name)));
    const hash = Array.from(sha1, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 20);
    const folder = await Promise.any(RECORDING_HOSTS.map(async (host) => {
      const url = `https://${host}.cloudfront.net/${hash}_${name}`;
      const res = await nativeFetch.call(window, `${url}/chunked/index-dvr.m3u8`);
      res.body?.cancel();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return url;
    })).catch(() => null);
    if (!folder) return null;
    folders.set(stream.id, Promise.resolve(folder));
    unlisted.set(stream.id, { __typename: 'User', id, login, displayName });
    return stream.id;
  }

  async function currentRecordingID(userID) {
    const data = await gql(
      'query($id:ID!){user(id:$id){id login displayName stream{id createdAt} videos(first:3,sort:TIME,type:ARCHIVE){edges{node{id status}}}}}',
      { id: userID },
    );
    const user = data?.user;
    const listed = user?.videos?.edges?.find((e) => e.node?.status === 'RECORDING');
    if (listed) return listed.node.id;
    return user?.stream ? findUnlistedRecording(user) : null;
  }

  // ─── Rewind seek bar ──────────────────────────────────────────────────────
  // Twitch ships a rewind seek bar, but only shows it when the viewer is
  // eligible (DVRAvailabilityQuery) and the server hands out the ID of the
  // recording (DVRVideoIDQuery). Both answers are completed here; the seek bar,
  // chapters, "Live" button and the return to live after watching at 2x are
  // Twitch's own.

  function grantEligibility(data) {
    const channel = data?.user?.channel;
    if (channel) {
      channel.activePremiumEvent = {
        __typename: 'PremiumEvent',
        id: `player-plus-${channel.id}`,
        ...channel.activePremiumEvent,
        isDvrEligible: true,
      };
    } else if (data?.currentUser?.turboStatus) {
      // The channel field is behind a Twitch feature flag; this is the other way in
      data.currentUser.turboStatus.hasActiveTurbo = true;
    }
  }

  async function fillRecordingID(data) {
    const user = data?.user;
    if (!user || user.channel?.self?.dvr?.vodID || user.stream?.dvr?.vodID) return;
    const vodID = await currentRecordingID(user.id);
    if (!vodID) return;
    const dvr = { __typename: 'UserDVRProperties', vodID };
    if (user.channel) {
      // Logged in
      user.channel.self = { __typename: 'ChannelSelfEdge', id: user.channel.id, ...user.channel.self, dvr };
    } else if (user.stream) {
      user.stream.dvr = dvr;
    }
  }

  // Twitch knows no video by an unlisted recording's ID. Playback needs a token
  // to go on (the playlist request it leads to is answered in the worker), and
  // a missing content classification puts up a warning.
  function fillUnlisted(operation, data, vodID) {
    if (operation?.startsWith('PlaybackAccessToken')) {
      data.videoPlaybackAccessToken ??= {
        __typename: 'PlaybackAccessToken',
        value: JSON.stringify({ expires: Math.floor(Date.now() / 1000) + 86400 }),
        signature: '0',
        authorization: { __typename: 'PlaybackAccessTokenAuthorization', isForbidden: false, forbiddenReasonCode: 'NONE' },
      };
    }
    if (operation === 'ContentClassificationContext') {
      data.video ??= {
        __typename: 'Video',
        id: vodID,
        broadcastType: 'ARCHIVE',
        game: null,
        owner: unlisted.get(vodID),
        contentClassificationLabels: [],
        contentClassificationLabelPolicyProperties: {
          __typename: 'ContentClassificationLabelPolicyProperties',
          signPostProperties: {
            __typename: 'ContentClassificationLabelPolicySignPostProperties',
            signPost: 'SIGN_POST_NOT_REQUIRED',
            contentClassificationLabels: [],
          },
          contentGateProperties: {
            __typename: 'ContentClassificationLabelPolicyContentGateProperties',
            contentGate: 'CONTENT_GATE_NOT_REQUIRED',
          },
        },
      };
    }
  }

  async function completeResponse(res, unlistedID) {
    try {
      const json = await res.clone().json();
      for (const { data, extensions } of [json].flat()) {
        const operation = extensions?.operationName;
        if (operation === 'DVRAvailabilityQuery') grantEligibility(data);
        if (operation === 'DVRVideoIDQuery') await fillRecordingID(data);
        if (unlistedID && data) fillUnlisted(operation, data, unlistedID);
      }
      return new Response(JSON.stringify(json), { status: res.status, statusText: res.statusText, headers: res.headers });
    } catch (e) {
      warn('response left untouched', e);
      return res;
    }
  }

  window.fetch = function fetch(input, init) {
    const response = nativeFetch.apply(this, arguments);
    const body = typeof init?.body === 'string' ? init.body : '';
    const unlistedID = body && [...unlisted.keys()].find((id) => body.includes(`"${id}"`));
    const isDvrQuery = /"DVR(Availability|VideoID)Query"/.test(body);
    return isDvrQuery || unlistedID ? response.then((res) => completeResponse(res, unlistedID)) : response;
  };

  // ─── Player worker ────────────────────────────────────────────────────────
  // The player downloads inside a Web Worker, so this function runs there:
  // - Muted parts are served as `N-muted.ts|mp4`, but Twitch often keeps the
  //   original next to them for a while: ask for the original first.
  // - When Twitch refuses a recording's playlist (subscriber-only or unlisted),
  //   build one from the files on the CDN.
  // It talks to the page over a BroadcastChannel, so the player's own messages
  // stay untouched.

  function workerHook() {
    const realFetch = self.fetch;
    const page = new BroadcastChannel('player-plus');
    const SEGMENT = /^([^?#]+\/\d+)-(?:un)?muted(\.(?:ts|mp4).*)$/;
    const checked = new Set(); // recordings whose muted parts were reported
    let vodID = null;

    const text = async (url) => {
      const res = await realFetch.call(self, url);
      return res.ok ? res.text() : null;
    };

    async function original(url, makeRequest) {
      const segment = SEGMENT.exec(url);
      for (const suffix of segment ? ['-unmuted', ''] : []) {
        try {
          const res = await makeRequest(segment[1] + suffix + segment[2]);
          if (res.ok) return res;
        } catch (e) {
          if (e.name === 'AbortError') throw e;
        }
      }
      return null;
    }

    // Tells the page which muted parts still have their audio, one probe each
    async function reportMuted(playlistURL, playlist) {
      const id = vodID;
      if (!id || checked.has(id)) return;
      checked.add(id);
      const parts = [];
      let time = 0;
      let duration = 0;
      for (const line of playlist.split('\n')) {
        if (line.startsWith('#EXTINF:')) duration = parseFloat(line.slice(8));
        if (!line.trim() || line.startsWith('#')) continue;
        if (/-(?:un)?muted\./.test(line)) {
          const last = parts.at(-1);
          if (last && time - last.end < 0.5) {
            last.end = time + duration;
            last.urls.push(line.trim());
          } else {
            parts.push({ start: time, end: time + duration, urls: [line.trim()] });
          }
        }
        time += duration;
      }
      const queue = [...parts];
      await Promise.all(Array.from({ length: 6 }, async () => {
        for (let part = queue.shift(); part; part = queue.shift()) {
          const url = new URL(part.urls[part.urls.length >> 1], playlistURL).href;
          const res = await original(url, (u) => realFetch.call(self, u)).catch(() => null);
          part.recovered = !!res;
          res?.body?.cancel();
        }
      }));
      page.postMessage({ muted: { vodID: id, parts: parts.map(({ start, end, recovered }) => ({ start, end, recovered })) } });
    }

    function askFolder(id) {
      return new Promise((resolve) => {
        const answer = ({ data }) => {
          if (data.folderOf === id) done(data.folder);
        };
        const done = (folder) => {
          clearTimeout(timer);
          page.removeEventListener('message', answer);
          resolve(folder);
        };
        const timer = setTimeout(done, 5000, null);
        page.addEventListener('message', answer);
        page.postMessage({ askFolder: id });
      });
    }

    async function buildMaster(folder) {
      const RENDITIONS = [
        ['chunked', 1920, 1080, 60, 8000], ['1080p60', 1920, 1080, 60, 6000], ['720p60', 1280, 720, 60, 3400],
        ['720p30', 1280, 720, 30, 2400], ['480p30', 852, 480, 30, 1400], ['360p30', 640, 360, 30, 700], ['160p30', 284, 160, 30, 290],
      ];
      const variants = await Promise.all(RENDITIONS.map(async ([name, width, height, fps, kbps]) => {
        const url = `${folder}/${name}/index-dvr.m3u8`;
        const playlist = await text(url);
        if (!playlist) return '';
        // The source can be HEVC or AV1, which this playlist doesn't describe
        const init = /#EXT-X-MAP:URI="([^"]+)"/.exec(playlist)?.[1];
        if (init && !(await text(new URL(init, url)))?.includes('avcC')) return '';
        return `#EXT-X-STREAM-INF:BANDWIDTH=${kbps * 1000},CODECS="avc1.64002A,mp4a.40.2",RESOLUTION=${width}x${height},FRAME-RATE=${fps},` +
          `STABLE-VARIANT-ID="${name}",IVS-NAME="${name === 'chunked' ? `${height}p${fps}` : name}",IVS-VARIANT-SOURCE="${name === 'chunked' ? 'source' : 'transcode'}"\n${url}\n`;
      }));
      return variants.some(Boolean) ? `#EXTM3U\n${variants.join('')}` : null;
    }

    self.fetch = async function fetch(input, init) {
      const isRequest = input instanceof Request;
      const url = isRequest ? input.url : String(input);

      const unmuted = await original(url, (u) => realFetch.call(self, isRequest ? new Request(u, input) : u, init));
      if (unmuted) return unmuted;
      const segment = SEGMENT.exec(url);
      if (segment) return realFetch.call(self, isRequest ? new Request(`${segment[1]}-muted${segment[2]}`, input) : `${segment[1]}-muted${segment[2]}`, init);

      const res = await realFetch.apply(self, arguments);
      const vod = /^https:\/\/usher\.ttvnw\.net\/vod\/(?:v2\/)?(\d+)\.m3u8/.exec(url);
      if (vod) {
        vodID = vod[1];
        if (!res.ok) {
          const folder = await askFolder(vodID);
          const master = folder && await buildMaster(folder);
          if (master) return new Response(master, { headers: { 'Content-Type': 'application/vnd.apple.mpegurl' } });
        }
      } else if (res.ok && /\/index-(?:dvr|muted-\w+)\.m3u8/.test(url)) {
        res.clone().text().then((playlist) => reportMuted(url, playlist)).catch(() => {});
      }
      return res;
    };
  }

  // Ad blockers such as vaft drop Worker subclasses whose source mentions the
  // site by name, so keep that word out of this class.
  const PlayerWorker = class Worker extends window.Worker {
    constructor(url, options) {
      let hooked = url;
      try {
        if (String(url).startsWith(`blob:${location.origin}/`)) {
          const xhr = new XMLHttpRequest();
          xhr.open('GET', url, false); // the blob may be revoked right after this call
          xhr.send();
          hooked = URL.createObjectURL(
            new Blob([`(${workerHook})();\n`, xhr.responseText], { type: 'text/javascript' }),
          );
        }
      } catch (e) {
        warn('worker left untouched', e);
        hooked = url;
      }
      super(hooked, options);
    }
  };
  window.Worker = PlayerWorker;
  // TwitchAdBlock (scamorza) ignores assignments. Its own class stays in use as
  // the parent of this one.
  if (window.Worker !== PlayerWorker) {
    Object.defineProperty(window, 'Worker', { configurable: true, writable: true, value: PlayerWorker });
  }

  const mutedParts = new Map(); // recording ID -> [{ start, end, recovered }]
  const workers = new BroadcastChannel('player-plus');
  workers.addEventListener('message', async ({ data }) => {
    if (data.muted) mutedParts.set(data.muted.vodID, data.muted.parts);
    if (data.askFolder) {
      const folder = await recordingFolder(data.askFolder).catch(() => null);
      if (folder) workers.postMessage({ folderOf: data.askFolder, folder });
    }
  });

  // ─── What is playing ──────────────────────────────────────────────────────

  function* reactProps(el) {
    const key = el && Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
    for (let fiber = el?.[key]; fiber; fiber = fiber.return) if (fiber.memoizedProps) yield fiber.memoizedProps;
  }

  const AD_SELECTOR = '[data-a-target="video-ad-label"], [data-test-selector="ad-overlay-component"]';

  // Null while there is no player with controls on the page
  function readPlayback() {
    const controls = document.querySelector('[data-a-target="video-player"] .player-controls__left-control-group');
    let player, content, seek;
    for (const props of reactProps(controls)) {
      player ??= props.mediaPlayerInstance;
      if (props.value?.setPlayerContent) content ??= props.value.content;
      if (props.value?.dvrSeek) seek ??= props.value.dvrSeek;
      if (player && content && seek) break;
    }
    if (!player || !content) return null;
    const isLive = content.type === 'live' && player.getDuration() === Infinity;
    const isRewound = content.type === 'vod' && !!content.isDVR;
    // Seconds into the stream; the recording runs on the same clock
    const position = player.getPosition() + (isLive ? player.getStartOffset() : 0);
    return {
      controls,
      player,
      isLive,
      isRewound,
      position,
      paused: player.isPaused(),
      channel: content.channelLogin,
      vodID: isRewound || content.type === 'vod' ? content.vodID : content.dvrVideoID,
      startedAt: player.getSyncTime() - position * 1000,
      isAdShowing: [...document.querySelectorAll(AD_SELECTOR)].some((el) => el.getClientRects().length),
      goLive: () => seek?.(1, 1), // Twitch treats a seek to the end as "go live"
      rewindTo: (seconds, uptime) => seek?.(seconds, uptime),
    };
  }

  // ─── Latency pill ─────────────────────────────────────────────────────────

  const LAGGING_S = 8;

  const style = document.createElement('style');
  style.textContent = `
    #pp-pill { position: relative; align-self: center; margin-inline-start: .5rem; }
    #pp-pill > button { display: flex; align-items: center; gap: .6rem; height: 2.6rem; padding: 0 1rem;
      border: 1px solid rgba(255,255,255,.25); border-radius: 1.3rem; background: rgba(20,20,31,.65); color: #fff;
      font: 600 1.3rem/1 inherit; font-variant-numeric: tabular-nums; white-space: nowrap; cursor: pointer; }
    #pp-pill > button:hover { background: rgba(39,38,56,.85); border-color: rgba(255,255,255,.5); }
    #pp-pill > button::before { content: ''; width: .7rem; height: .7rem; border-radius: 50%; background: #22c55e; }
    #pp-pill.lagging > button { border-color: rgba(245,158,11,.55); }
    #pp-pill.lagging > button::before { background: #f59e0b; }
    #pp-pill.rewound > button::before { background: #eb0400; }
    #pp-pill svg { width: 1.3rem; height: 1.3rem; fill: currentColor; opacity: .85; }
    #pp-pill.adjusting svg { fill: #22c55e; opacity: 1; }
    .pp-popup { position: absolute; bottom: calc(100% + .8rem); left: 0; z-index: 10; padding: .8rem 1.2rem; border-radius: .6rem;
      background: rgba(20,20,31,.95); color: #fff; font-size: 1.3rem; line-height: 1.5; white-space: nowrap; }
    .pp-popup label { display: flex; align-items: center; gap: .8rem; padding: .4rem 0; cursor: pointer; }
    [data-pp-hidden] { display: none !important; }
    .chat-scrollable-area__message-container:has(> [data-pp-past]) { display: flex; flex-direction: column; }
    [data-pp-past] { order: -1; }
    #pp-muted { position: absolute; inset: 0; pointer-events: none; }
    #pp-muted > i { position: absolute; top: 0; bottom: 0; min-width: 2px; background: #ef4444; }
    #pp-muted > i.recovered { background: #22c55e; }
    #pp-preview { position: absolute; bottom: 5.2rem; z-index: 5; width: 192px; height: 108px; border-radius: .4rem;
      background: #18181b; box-shadow: 0 0 0 1px rgba(255,255,255,.3); pointer-events: none; }
  `;

  const pill = document.createElement('div');
  pill.id = 'pp-pill';
  pill.innerHTML = '<button type="button"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l11 7-11 7zM17 5h3v14h-3z"/></svg></button>';
  const pillButton = pill.firstChild;
  const pillText = pillButton.firstChild;
  let popup = null;
  let popupTimer = 0;

  function showPopup(content, ms) {
    closePopup();
    popup = document.createElement('div');
    popup.className = 'pp-popup';
    popup.append(content);
    pill.append(popup);
    if (ms) popupTimer = setTimeout(closePopup, ms);
  }

  function closePopup() {
    clearTimeout(popupTimer);
    popup?.remove();
    popup = null;
  }

  function settingsMenu() {
    const menu = document.createDocumentFragment();
    for (const key of ['autoCatchUp', 'chatSync', 'previews']) {
      const row = document.createElement('label');
      const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: settings[key] });
      box.addEventListener('change', () => {
        settings[key] = box.checked;
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      });
      row.append(box, translate(key));
      menu.append(row);
    }
    return menu;
  }

  pillButton.addEventListener('click', () => {
    pillButton.blur(); // or the space bar would press it again instead of pausing
    const playback = readPlayback();
    if (playback) showPopup(syncToLive(playback), 2000);
  });
  pillButton.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    showPopup(settingsMenu());
  });
  document.addEventListener('pointerdown', (e) => {
    if (popup && !pill.contains(e.target)) closePopup();
  });

  function formatDelay(seconds) {
    if (seconds < 60) return `${seconds.toFixed(1)}s`;
    const s = Math.floor(seconds);
    const parts = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
    if (!parts[0]) parts.shift();
    return `−${parts.map((n, i) => (i ? String(n).padStart(2, '0') : n)).join(':')}`;
  }

  function updatePill(playback) {
    const delay = playback?.isLive ? playback.player.getLiveLatency()
      : playback?.isRewound && playback.player.getSyncTime() ? (Date.now() - playback.player.getSyncTime()) / 1000
        : 0;
    if (!(delay > 0) || playback.isAdShowing) {
      pill.remove();
      return;
    }
    if (pill.parentNode !== playback.controls) playback.controls.append(pill);
    pillText.textContent = formatDelay(delay);
    pill.classList.toggle('rewound', playback.isRewound);
    pill.classList.toggle('lagging', playback.isLive && delay >= LAGGING_S);
    pill.classList.toggle('adjusting', autoRate !== 1);
    pillButton.title = [
      translate(playback.isRewound ? 'rewound' : 'behind'),
      autoRate !== 1 && `${translate('adjusting')} (${autoRate}x)`,
      translate('openSettings'),
    ].filter(Boolean).join('\n');
  }

  // ─── Catching up ──────────────────────────────────────────────────────────
  // The buffer goes up and down with every segment; only its low point is time
  // that can be given up without stalling.

  const POLL_MS = 500;
  const WINDOW = 12; // samples: 6 s, a few segment downloads
  const SAFETY_S = 1; // low point to keep
  const FASTER = 1.03;
  const SLOWER = 0.97;
  const REFUSED_MS = 30_000;

  let buffers = [];
  let autoRate = 1;
  let refusedUntil = 0;

  function syncToLive({ player, paused, isRewound, goLive }) {
    if (isRewound) {
      goLive();
      return translate('backToLive');
    }
    if (paused) {
      lastLive = null;
      player.play(); // resuming a live stream starts over at the live edge
      return translate('synced');
    }
    const slack = Math.min(...buffers) - SAFETY_S;
    if (!(slack >= 0.3) || !Number.isFinite(slack)) return translate('closest');
    buffers = [];
    setAutoRate(player, 1);
    player.seekTo(player.getPosition() + slack);
    return `${translate('synced')} (−${slack.toFixed(1)}s)`;
  }

  function wantedRate() {
    if (buffers.length < WINDOW) return autoRate;
    const low = Math.min(...buffers);
    if (autoRate === FASTER) return low > SAFETY_S ? FASTER : 1;
    if (autoRate === SLOWER) return low < SAFETY_S ? SLOWER : 1;
    if (low >= SAFETY_S + 0.7) return FASTER;
    return low < 0.4 ? SLOWER : 1;
  }

  function setAutoRate(player, rate) {
    if (rate === autoRate) return;
    autoRate = rate;
    player?.setPlaybackRate(rate);
  }

  function adjustRate(playback) {
    const steady = playback?.isLive && !playback.paused && !playback.isAdShowing;
    buffers = steady ? [...buffers, playback.player.getBufferDuration()].slice(-WINDOW) : [];
    if (autoRate !== 1 && playback && Math.abs(playback.player.getPlaybackRate() - autoRate) > 0.005) {
      // On low-latency streams the player manages the rate itself and turns
      // down changes it has no use for
      autoRate = 1;
      refusedUntil = Date.now() + REFUSED_MS;
    }
    const active = steady && settings.autoCatchUp && Date.now() > refusedUntil;
    setAutoRate(playback?.player, active ? wantedRate() : 1);
  }

  // ─── Resuming after a pause ───────────────────────────────────────────────
  // Twitch means to go on from the recording after a longer pause, but often
  // ends up at the live edge.

  const RESUME_AFTER_S = 20; // the recording is about this far behind live

  let lastLive = null; // { vodID, position, at } when the live stream last played

  function resumeAfterPause(playback) {
    if (!playback?.isLive || !playback.vodID || playback.isAdShowing) {
      if (!playback?.isAdShowing) lastLive = null;
      return;
    }
    if (playback.paused) {
      if (lastLive) lastLive.paused = true;
      return;
    }
    const away = lastLive?.vodID === playback.vodID ? (Date.now() - lastLive.at) / 1000 : 0;
    if (away > RESUME_AFTER_S && lastLive.paused) {
      const { position } = lastLive;
      lastLive = null;
      playback.rewindTo(position, position + away);
      return;
    }
    lastLive = { vodID: playback.vodID, position: playback.position, at: Date.now(), paused: false };
  }

  // ─── Muted parts on the seek bar ──────────────────────────────────────────

  const mutedOverlay = document.createElement('div');
  mutedOverlay.id = 'pp-muted';
  let mutedShown = null;

  function updateMuted(playback) {
    const parts = playback && !playback.isLive && !playback.isRewound ? mutedParts.get(playback.vodID) : null;
    const bar = parts?.length && document.querySelector('[data-a-target="player-seekbar"] .seekbar-bar');
    if (!bar) {
      mutedOverlay.remove();
      return;
    }
    if (mutedShown !== parts) {
      const duration = playback.player.getDuration();
      mutedOverlay.replaceChildren(...parts.map(({ start, end, recovered }) => {
        const mark = document.createElement('i');
        mark.className = recovered ? 'recovered' : '';
        mark.style.left = `${start / duration * 100}%`;
        mark.style.width = `${(end - start) / duration * 100}%`;
        return mark;
      }));
      mutedShown = parts;
    }
    if (mutedOverlay.parentNode !== bar) bar.append(mutedOverlay);
  }

  // ─── Chat while rewound ───────────────────────────────────────────────────
  // Twitch's chat keeps showing the live messages. While rewound, those are
  // held back at the chat's WebSocket and the recording's messages are fed in
  // instead, in step with the video. Twitch and chat extensions then render
  // them like any other message. The two logs share the chat's list: the lines
  // of the one that isn't playing are hidden.

  const CHAT_CONTEXT = 30; // messages shown right after a seek or the return to live
  const CHAT_AHEAD_S = 15;
  const CHAT_RETRY_MS = 5000;
  const HELD_MAX = 150; // about what the chat itself keeps

  const chat = { socket: null, replay: null, held: [], pastPrefix: null };

  window.WebSocket = class WebSocket extends window.WebSocket {
    constructor(url, protocols) {
      super(url, protocols);
      if (!String(url).includes('irc-ws.chat.')) return;
      chat.socket = this;
      this.addEventListener('message', holdLiveMessages);
    }
  };

  function holdLiveMessages(event) {
    if (!event.isTrusted || !chat.replay || typeof event.data !== 'string') return;
    const lines = event.data.split('\r\n').filter(Boolean);
    const target = new RegExp(`^(?:@\\S+ )?\\S+ (?:PRIVMSG|USERNOTICE|CLEARMSG|CLEARCHAT) #${chat.replay.channel}(?: |$)`);
    const live = lines.filter((line) => target.test(line));
    if (!live.length) return;
    event.stopImmediatePropagation();
    chat.held = [...chat.held, ...live].slice(-HELD_MAX);
    feedChat(lines.filter((line) => !target.test(line)));
  }

  function feedChat(lines) {
    if (lines.length) chat.socket?.dispatchEvent(new MessageEvent('message', { data: `${lines.join('\r\n')}\r\n` }));
  }

  const escapeTag = (value) => String(value).replace(/[\\; \r\n]/g, (c) => ({ '\\': '\\\\', ';': '\\:', ' ': '\\s', '\r': '\\r', '\n': '\\n' })[c]);

  function toIrc({ id, createdAt, commenter, message }, { idPrefix, channel, roomID }) {
    let text = '';
    const emotes = {};
    for (const fragment of message.fragments) {
      const start = [...text].length;
      if (fragment.emote) (emotes[fragment.emote.emoteID] ??= []).push(`${start}-${start + [...fragment.text].length - 1}`);
      text += fragment.text;
    }
    const tags = {
      badges: message.userBadges.filter((b) => b.setID).map((b) => `${b.setID}/${b.version}`).join(','),
      color: message.userColor ?? '',
      'display-name': commenter.displayName,
      emotes: Object.entries(emotes).map(([emote, ranges]) => `${emote}:${ranges.join(',')}`).join('/'),
      id: idPrefix + id,
      'room-id': roomID,
      'tmi-sent-ts': Date.parse(createdAt),
      'user-id': commenter.id,
    };
    const prefix = `${commenter.login}!${commenter.login}@${commenter.login}.tmi.twitch.tv`;
    return `@${Object.entries(tags).map(([k, v]) => `${k}=${escapeTag(v)}`).join(';')} :${prefix} PRIVMSG #${channel} :${text.replace(/[\r\n]+/g, ' ')}`;
  }

  async function fetchComments(replay, offset) {
    const data = await gql(
      'query($id:ID!,$offset:Int){video(id:$id){owner{id} comments(contentOffsetSeconds:$offset){edges{node{id contentOffsetSeconds createdAt ' +
      'commenter{id login displayName} message{fragments{text emote{emoteID}} userBadges{setID version} userColor}}}}}}',
      { id: replay.vodID, offset: Math.max(0, Math.floor(offset)) },
    );
    if (!data?.video?.comments) throw new Error('no comments');
    replay.roomID = data.video.owner?.id ?? '';
    const fresh = data.video.comments.edges.map((e) => e.node).filter((node) => node.commenter && !replay.seen.has(node.id));
    for (const node of fresh) replay.seen.add(node.id);
    replay.queue.push(...fresh);
    replay.queue.sort((a, b) => a.contentOffsetSeconds - b.contentOffsetSeconds);
    return data.video.comments.edges.at(-1)?.node.contentOffsetSeconds ?? offset;
  }

  // Paging by cursor needs an integrity token, so the next block is asked for
  // by time; blocks overlap and repeats are dropped by ID.
  async function loadComments(replay) {
    if (replay.loading || Date.now() < replay.retryAt || replay.loadedTo - replay.position > CHAT_AHEAD_S) return;
    replay.loading = true;
    try {
      const from = Math.max(replay.loadedTo, replay.position - 10);
      const last = await fetchComments(replay, from);
      if (last >= from) replay.loadedTo = last + 1;
      else replay.retryAt = Date.now() + CHAT_RETRY_MS; // nothing newer recorded yet
    } catch (e) {
      warn('chat replay', e);
      replay.retryAt = Date.now() + CHAT_RETRY_MS;
    } finally {
      replay.loading = false;
    }
  }

  // Every rewind and seek is a replay of its own, told apart by the prefix of
  // its message IDs. Twitch shows an ID only once, so this also lets messages
  // that are already in the live log be shown again.
  const REPLAY_ID = 'player-plus-';
  let replays = 0;

  function showLine(line, visible) {
    line.toggleAttribute('data-pp-hidden', !visible);
  }

  function messageOf(line) {
    const fiber = line[Object.keys(line).find((k) => k.startsWith('__reactFiber$'))];
    return fiber?.child?.memoizedProps?.message;
  }

  function replayOf(line) {
    const id = String(messageOf(line)?.id ?? '');
    return id.startsWith(REPLAY_ID) ? id : null;
  }

  // Lines that come in while rewound and aren't from a replay are the viewer's
  // own messages and Twitch's notices, so those stay visible.
  const chatLines = new MutationObserver((changes) => {
    for (const { addedNodes } of changes) {
      for (const line of addedNodes) {
        const id = line.nodeType === Node.ELEMENT_NODE && replayOf(line);
        if (!id) continue;
        const isPast = id.startsWith(chat.pastPrefix);
        line.toggleAttribute('data-pp-past', isPast); // goes above the live log
        showLine(line, chat.replay ? id.startsWith(chat.replay.idPrefix) : isPast);
      }
    }
  });

  const findChatList = () => document.querySelector('.chat-scrollable-area__message-container');
  let chatList = null;

  function switchChat(replay) {
    chat.replay = replay;
    chatLines.disconnect();
    chatList = findChatList();
    if (!chatList) return;
    for (const line of chatList.children) {
      const id = replayOf(line);
      showLine(line, replay ? !!id?.startsWith(replay.idPrefix) : !id);
    }
    chatLines.observe(chatList, { childList: true });
  }

  const newReplay = (vodID, channel, position) => ({
    idPrefix: `${REPLAY_ID}${++replays}-`, vodID, channel, position,
    queue: [], seen: new Set(), loadedTo: position - 10, loading: false, retryAt: 0, started: false,
  });

  // The live log only has what was sent since the page was opened. Where that
  // isn't much, the messages before it are taken from the recording.
  async function fillPast({ vodID, channel }, held) {
    const times = [...chatList?.children ?? []].filter((line) => !replayOf(line)).map(messageOf)
      .filter((message) => message?.user).map((message) => Number(message.timestamp));
    times.push(...held.map((line) => Number(/[@;]tmi-sent-ts=(\d+)[^ ]* \S+ PRIVMSG /.exec(line)?.[1])).filter(Boolean));
    const missing = CHAT_CONTEXT - times.length;
    if (missing <= 0) return;
    const oldest = Math.min(Date.now(), ...times);
    const past = newReplay(vodID, channel, 0);
    chat.pastPrefix = past.idPrefix;
    // Counted from the recording's end: the player's clock is off right after the return
    const { video } = await gql('query($id:ID!){video(id:$id){lengthSeconds}}', { id: vodID });
    await fetchComments(past, video.lengthSeconds - (Date.now() - oldest) / 1000 - 30);
    if (chat.replay || chat.pastPrefix !== past.idPrefix) return;
    feedChat(past.queue.filter((node) => Date.parse(node.createdAt) < oldest).slice(-missing).map((node) => toIrc(node, past)));
  }

  function updateChat(playback) {
    const rebuilt = replays > 0 && findChatList() !== chatList;
    if (rebuilt) switchChat(chat.replay);
    const wanted = settings.chatSync && playback?.isRewound && !unlisted.has(playback.vodID) && chat.socket?.readyState === WebSocket.OPEN;
    if (!wanted) {
      if (!chat.replay) return;
      const last = chat.replay;
      const held = chat.held;
      chat.held = [];
      switchChat(null);
      // Without a player for a moment (an ad, a reload) this is still the same chat
      if (playback ? playback.channel !== last.channel : rebuilt) return;
      feedChat(held);
      if (playback) fillPast(last, held).catch((e) => warn('chat before the live log', e));
      return;
    }
    const { vodID, channel, position } = playback;
    if (!playback.player.getSyncTime()) return; // still loading, the position isn't known yet
    let replay = chat.replay;
    const jumped = replay && (position < replay.position - 1 || position > replay.position + 10);
    if (!replay || replay.vodID !== vodID || jumped) {
      replay = newReplay(vodID, channel, position);
      switchChat(replay);
    }
    replay.position = position;
    loadComments(replay);
    const due = replay.queue.findIndex((node) => node.contentOffsetSeconds > position);
    const ready = replay.queue.splice(0, due < 0 ? replay.queue.length : due);
    if (!ready.length) return;
    feedChat((replay.started ? ready : ready.slice(-CHAT_CONTEXT)).map((node) => toIrc(node, replay)));
    replay.started = true;
  }

  // ─── Seek bar previews ────────────────────────────────────────────────────
  // Twitch only makes preview images once a stream has ended. Segments start
  // with a keyframe, so the start of the nearest one gives a picture for every
  // 10 s. Extracting it from MPEG-TS and fMP4 is adapted from Twitch Rewind (see
  // the notice at the end of this file).

  const PREVIEW_RENDITIONS = ['160p30', '360p30', '480p30', '720p30', '720p60', 'chunked'];
  const PREVIEW_TTL_MS = 15_000;
  const PREVIEW_DELAY_MS = 80;

  const canvas = Object.assign(document.createElement('canvas'), { id: 'pp-preview', width: 384, height: 216 });
  const preview = { vodID: null, source: null, frames: new Map(), busy: false, wanted: null, timer: 0 };

  const hex = (byte) => byte.toString(16).padStart(2, '0');
  const u32 = (b, p) => ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0;

  // First keyframe of an MPEG-TS segment: { codec, data }, or null when `b` is too short
  function tsKeyframe(b) {
    let pid = -1;
    let unit = null;
    for (let at = 0; at + 188 <= b.length; at += 188) {
      if (b[at] !== 0x47) throw new Error('not MPEG-TS');
      if (!(b[at + 3] & 0x10)) continue; // no payload
      const packetPid = ((b[at + 1] & 0x1f) << 8) | b[at + 2];
      const start = at + 4 + (b[at + 3] & 0x20 ? 1 + b[at + 4] : 0);
      const isStart = b[at + 1] & 0x40;
      if (pid < 0 && isStart && u32(b, start) >>> 4 === 0x1e) pid = packetPid; // 00 00 01 E0: video
      if (packetPid !== pid) continue;
      if (isStart) {
        const keyframe = unit && avcKeyframe(unit);
        if (keyframe) return keyframe;
        unit = [...b.subarray(start + 9 + b[start + 8], at + 188)];
      } else {
        unit?.push(...b.subarray(start, at + 188));
      }
    }
    return null;
  }

  function avcKeyframe(unit) {
    let codec = null;
    for (let i = 0; i + 6 < unit.length; i++) {
      if (unit[i] || unit[i + 1] || unit[i + 2] !== 1) continue;
      const type = unit[i + 3] & 0x1f;
      if (type === 7) codec ??= `avc1.${hex(unit[i + 4])}${hex(unit[i + 5])}${hex(unit[i + 6])}`;
      if (type === 5 && codec) return { codec, data: new Uint8Array(unit) };
      if (type === 1 || type === 5) return null;
    }
    return null;
  }

  function* mp4Boxes(b, start, end) {
    for (let p = start; p + 8 <= end;) {
      const size = u32(b, p);
      if (size < 8) return;
      yield { type: String.fromCharCode(...b.subarray(p + 4, p + 8)), start: p, body: p + 8, end: p + size };
      p += size;
    }
  }

  const mp4Child = (b, box, type) => box && [...mp4Boxes(b, box.body, Math.min(box.end, b.length))].find((x) => x.type === type);

  function mp4Init(b) {
    const moov = [...mp4Boxes(b, 0, b.length)].find((x) => x.type === 'moov');
    for (const trak of mp4Boxes(b, moov.body, moov.end)) {
      const stsd = mp4Child(b, mp4Child(b, mp4Child(b, mp4Child(b, trak, 'mdia'), 'minf'), 'stbl'), 'stsd');
      const entry = stsd && [...mp4Boxes(b, stsd.body + 8, stsd.end)][0];
      if (entry?.type !== 'avc1' && entry?.type !== 'avc3') continue;
      const avcC = [...mp4Boxes(b, entry.body + 78, entry.end)].find((x) => x.type === 'avcC');
      const tkhd = mp4Child(b, trak, 'tkhd');
      const description = b.slice(avcC.body, avcC.end);
      return {
        track: u32(b, tkhd.body + (b[tkhd.body] === 1 ? 20 : 12)),
        codec: `avc1.${hex(description[1])}${hex(description[2])}${hex(description[3])}`,
        description,
      };
    }
    throw new Error('no H.264 track');
  }

  function mp4Keyframe(b, { track, codec, description }) {
    for (const moof of mp4Boxes(b, 0, b.length)) {
      if (moof.type !== 'moof') continue;
      if (moof.end > b.length) return null;
      for (const traf of mp4Boxes(b, moof.body, moof.end)) {
        const tfhd = traf.type === 'traf' && mp4Child(b, traf, 'tfhd');
        const trun = tfhd && u32(b, tfhd.body + 4) === track && mp4Child(b, traf, 'trun');
        if (!trun) continue;
        const defaults = u32(b, tfhd.body);
        let p = tfhd.body + 8 + (defaults & 1 ? 8 : 0) + (defaults & 2 ? 4 : 0) + (defaults & 8 ? 4 : 0);
        let size = defaults & 0x10 ? u32(b, p) : 0;
        const flags = u32(b, trun.body);
        p = trun.body + 8;
        const offset = flags & 1 ? u32(b, p) : 0;
        p += (flags & 1 ? 4 : 0) + (flags & 4 ? 4 : 0) + (flags & 0x100 ? 4 : 0);
        if (flags & 0x200) size = u32(b, p);
        const from = moof.start + offset;
        return from + size > b.length ? null : { codec, description, data: b.slice(from, from + size) };
      }
    }
    return null;
  }

  // Downloads `url` only until `parse` finds what it needs
  async function readUntil(url, parse) {
    const res = await nativeFetch.call(window, url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const reader = res.body.getReader();
    let buffer = new Uint8Array(0);
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return null;
      const grown = new Uint8Array(buffer.length + value.length);
      grown.set(buffer);
      grown.set(value, buffer.length);
      buffer = grown;
      const found = parse(buffer);
      if (!found) continue;
      reader.cancel().catch(() => {});
      return found;
    }
  }

  async function decodeFrame({ codec, description, data }) {
    const target = new OffscreenCanvas(canvas.width, canvas.height);
    let error = null;
    const decoder = new VideoDecoder({
      output: (frame) => {
        target.getContext('2d').drawImage(frame, 0, 0, target.width, target.height);
        frame.close();
      },
      error: (e) => { error = e; },
    });
    decoder.configure({ codec, description, optimizeForLatency: true });
    decoder.decode(new EncodedVideoChunk({ type: 'key', timestamp: 0, data }));
    await decoder.flush();
    decoder.close();
    if (error) throw error;
    return target;
  }

  async function loadPreviewSource(vodID) {
    const known = preview.source;
    if (known?.vodID === vodID && Date.now() - known.loadedAt < PREVIEW_TTL_MS) return known;
    const folder = await recordingFolder(vodID);
    for (const name of known?.vodID === vodID ? [known.name] : PREVIEW_RENDITIONS) {
      const url = `${folder}/${name}/index-dvr.m3u8`;
      const res = await nativeFetch.call(window, url);
      if (!res.ok) continue;
      const segments = [];
      let time = 0;
      let duration = 0;
      let init = null;
      for (const line of (await res.text()).split('\n')) {
        if (line.startsWith('#EXTINF:')) duration = parseFloat(line.slice(8));
        else if (line.startsWith('#EXT-X-MAP:')) init = new URL(/URI="([^"]+)"/.exec(line)[1], url).href;
        else if (line.trim() && !line.startsWith('#')) {
          segments.push({ start: time, url: new URL(line.trim(), url).href, init });
          time += duration;
        }
      }
      if (segments.length) return { vodID, name, segments, loadedAt: Date.now() };
    }
    throw new Error('no rendition');
  }

  const inits = new Map();

  async function grabFrame({ url, init }) {
    if (!init) return decodeFrame(await readUntil(url, tsKeyframe));
    if (!inits.has(init)) {
      inits.set(init, nativeFetch.call(window, init).then((res) => res.arrayBuffer()).then((data) => mp4Init(new Uint8Array(data))));
    }
    const info = await inits.get(init);
    return decodeFrame(await readUntil(url, (b) => mp4Keyframe(b, info)));
  }

  // One download at a time; when it lands, go on with wherever the pointer is now
  async function drawPreview() {
    if (preview.busy || !preview.wanted) return;
    preview.busy = true;
    const { vodID, time } = preview.wanted;
    try {
      const source = preview.source = await loadPreviewSource(vodID);
      const next = source.segments.findIndex((s) => s.start > time);
      const segment = source.segments.at(next < 0 ? -1 : Math.max(0, next - 1));
      if (!preview.frames.has(segment.url)) preview.frames.set(segment.url, await grabFrame(segment));
      if (preview.wanted) {
        canvas.getContext('2d').drawImage(preview.frames.get(segment.url), 0, 0);
        canvas.style.visibility = 'visible';
      }
    } catch (e) {
      warn('preview', e);
      preview.wanted = null;
    } finally {
      preview.busy = false;
    }
    if (preview.wanted && preview.wanted.time !== time) drawPreview();
  }

  function hidePreview() {
    clearTimeout(preview.timer);
    preview.wanted = null;
    canvas.remove();
  }

  document.addEventListener('pointermove', (e) => {
    const bar = settings.previews && e.target.closest?.('[data-a-target="player-seekbar"]');
    const playback = bar && readPlayback();
    if (!(playback?.isLive || playback?.isRewound) || !playback.vodID || typeof VideoDecoder !== 'function') {
      if (canvas.isConnected) hidePreview();
      return;
    }
    const box = bar.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    if (preview.vodID !== playback.vodID) {
      preview.vodID = playback.vodID;
      preview.frames.clear();
    }
    if (canvas.parentNode !== bar) {
      canvas.style.visibility = 'hidden';
      bar.append(canvas);
    }
    canvas.style.left = `${Math.min(box.width - 192, Math.max(0, fraction * box.width - 96))}px`;
    preview.wanted = { vodID: playback.vodID, time: fraction * (Date.now() - playback.startedAt) / 1000 };
    clearTimeout(preview.timer);
    preview.timer = setTimeout(drawPreview, PREVIEW_DELAY_MS);
  }, { passive: true });

  // ─── Main loop ────────────────────────────────────────────────────────────

  setInterval(() => {
    const playback = readPlayback();
    if (playback && !style.isConnected) document.head.append(style);
    adjustRate(playback);
    updatePill(playback);
    updateMuted(playback);
    updateChat(playback);
    resumeAfterPause(playback);
  }, POLL_MS);
})();

/*
Parts of the seek bar previews are adapted from Twitch Rewind
(https://github.com/Alban1911/TwitchRewind):

MIT License

Copyright (c) 2026 Alban1911

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
