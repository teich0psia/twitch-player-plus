// Runs the userscript against the real Twitch site.
//   npm run smoke [-- <live channel> <muted VOD id> <seconds>]
// Without arguments it picks a live channel and a recently muted VOD by itself.
// By default it runs logged out in headless Chrome. CDP=http://127.0.0.1:<port>
// uses an already open Chrome instead, with whatever account is logged in there.
// PART=live|hidden|vod runs one part, so that the parts can run side by side.
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');

const SCRIPT = fs.readFileSync(path.join(__dirname, '../twitch-player-plus.user.js'), 'utf8');
const EXTRA = process.env.EXTRA_SCRIPT ? fs.readFileSync(process.env.EXTRA_SCRIPT, 'utf8') : null;
const { CDP, SHOTS } = process.env;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`);
};

async function gql(query) {
  const res = await fetch('https://gql.twitch.tv/gql', {
    method: 'POST',
    headers: { 'Client-ID': 'kimne78kx3ncx6brgo4mv6wki5h1ko' },
    body: JSON.stringify({ query }),
  });
  return (await res.json()).data;
}

async function pickTargets() {
  const data = await gql(`{streams(first:30){edges{node{broadcaster{login videos(first:4,sort:TIME,type:ARCHIVE){edges{node{
    id status seekPreviewsURL muteInfo{mutedSegmentConnection{nodes{offset}}}}}}}}}}}`);
  let channel, hidden, vod;
  for (const { node: { broadcaster } } of data.streams.edges) {
    // Channels that publish no VOD of the stream; Twitch usually records it anyway
    if (!broadcaster.videos.edges.some((e) => e.node.status === 'RECORDING')) hidden ??= broadcaster.login;
    for (const { node } of broadcaster.videos.edges) {
      if (node.status === 'RECORDING') channel ??= broadcaster.login;
      const mute = node.muteInfo?.mutedSegmentConnection?.nodes?.[0];
      if (vod || !mute || node.status !== 'RECORDED' || !node.seekPreviewsURL) continue;
      const base = `${node.seekPreviewsURL.split('/storyboards')[0]}/audio_only/`;
      const playlist = await (await fetch(`${base}index-dvr.m3u8`)).text();
      const segment = /^\d+-unmuted\.\w+$/m.exec(playlist)?.[0];
      if (segment && (await fetch(base + segment)).ok) vod = { id: node.id, offset: mute.offset };
    }
  }
  return { channel, hidden, vod };
}

async function newPage(browser, { userscript = true } = {}) {
  const context = CDP ? browser.contexts()[0] : await browser.newContext({ viewport: { width: 1400, height: 900 }, locale: 'ja-JP' });
  const page = await context.newPage();
  const scripts = [EXTRA, userscript && SCRIPT];
  if (process.env.EXTRA_AFTER) scripts.reverse();
  await page.addInitScript(scripts.filter(Boolean).join('\n;\n'));
  // Rewind needs a login. Make only that check believe there is one, so the
  // logged-in branch runs without an account.
  if (!CDP) await context.route(/assets\.twitch\.tv\/.*core-.*\.js/, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/r=\(0,\w+\.QN\)\(\w+\.M3\),(?=s=\(n=\{channelID)/, 'r=!0,');
    await route.fulfill({ response, body });
  });
  page.on('console', (m) => m.text().includes('[Player Plus]') && console.log('      ', m.text()));
  return page;
}

const closePage = (page) => (CDP ? page.close() : page.context().close());
const shot = (page, name) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
const seekbar = '[data-a-target="player-seekbar"]';
const pill = '#pp-pill > button';
const playing = (page) => page.evaluate(async () => {
  const v = document.querySelector('[data-a-target="video-player"] video');
  const from = v.currentTime;
  await new Promise((r) => setTimeout(r, 3000));
  return { from, moved: v.currentTime - from };
});

// Ads and automatic quality changes pause playback for a while; wait them out.
async function resumes(page) {
  let result;
  for (let i = 0; i < 40 && !(result?.moved > 2); i++) result = await playing(page);
  return result;
}

const chatIDs = (page) => page.evaluate(() => window.__chat.splice(0));

async function rewindTo(page, fraction) {
  await page.mouse.move(600, 400);
  const box = await page.locator(seekbar).first().boundingBox();
  await page.mouse.move(box.x + box.width * fraction, box.y + box.height / 2, { steps: 4 });
  const previewed = await page.waitForFunction(() => {
    const canvas = document.querySelector('#pp-preview');
    if (canvas?.style.visibility !== 'visible') return false;
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    return new Set(data.filter((_, i) => i % 997 === 0)).size > 8; // an actual picture
  }, null, { timeout: 15_000 }).then(() => true, () => false);
  await page.mouse.click(box.x + box.width * fraction, box.y + box.height / 2);
  await page.waitForSelector('#pp-pill.rewound', { state: 'attached', timeout: 180_000 });
  await page.waitForTimeout(4000);
  return { previewed, ...(await resumes(page)) };
}

async function testLive(browser, channel, { unlisted = false } = {}) {
  console.log(`-- ${channel}${unlisted ? ' (publishes no VOD)' : ''}`);
  const page = await newPage(browser);
  // What reaches the chat, whether live or fed in: the time each message was sent
  await page.addInitScript(() => {
    window.__chat = [];
    const { addEventListener } = WebSocket.prototype;
    WebSocket.prototype.addEventListener = function (type, listener, ...rest) {
      if (type !== 'message' || !this.url.includes('irc-ws') || listener.name === 'holdLiveMessages') return addEventListener.call(this, type, listener, ...rest);
      return addEventListener.call(this, type, function (e) {
        for (const m of String(e.data).matchAll(/tmi-sent-ts=(\d+)[^\r\n]* PRIVMSG /g)) window.__chat.push(Number(m[1]));
        return listener.call(this, e);
      }, ...rest);
    };
    let native = WebSocket.prototype; // below the userscript's subclass
    while (!Object.hasOwn(native, 'onmessage')) native = Object.getPrototypeOf(native);
    const { set } = Object.getOwnPropertyDescriptor(native, 'onmessage');
    Object.defineProperty(native, 'onmessage', {
      set(listener) {
        const spied = this.url.includes('irc-ws') && listener ? (e) => {
          for (const m of String(e.data).matchAll(/tmi-sent-ts=(\d+)[^\r\n]* PRIVMSG /g)) window.__chat.push(Number(m[1]));
          return listener.call(this, e);
        } : listener;
        set.call(this, spied);
      },
    });
  });
  await page.goto(`https://www.twitch.tv/${channel}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector(pill, { state: 'attached', timeout: 180_000 }); // hidden during pre-roll ads
  await page.waitForTimeout(9000);
  const read = async () => parseFloat(await page.textContent(pill));

  await page.mouse.move(600, 400);
  await shot(page, `${channel}-live`);
  if (!unlisted) {
    const before = await read();
    await page.click(pill);
    const feedback = await page.textContent('.pp-popup');
    await page.waitForTimeout(4000);
    const after = await read();
    check('latency pill', before > 0, `${before}s`);
    check('click catches up', !/\d/.test(feedback) || after < before, `${before}s -> ${after}s (${feedback})`);
    check('still playing after catch-up', (await resumes(page)).moved > 2);
  }

  check('rewind seek bar', await page.locator(seekbar).count() > 0);
  await chatIDs(page);
  const chatLines = () => page.$$eval('.chat-scrollable-area__message-container > *', (all) => all.filter((el) => el.getClientRects().length).map((el) => el.innerText.trim()).filter(Boolean));
  const log = (await chatLines()).slice(-5);
  const rewound = await rewindTo(page, 0.5);
  check('seek bar preview', rewound.previewed);
  check('rewind plays', rewound.moved > 2, `at ${rewound.from.toFixed(0)}s, pill ${await page.textContent(pill)}`);
  if (!unlisted) {
    await page.waitForTimeout(8000);
    const shown = await page.evaluate(() => {
      const el = document.querySelector('[data-a-target="video-player"]');
      let player;
      for (let f = el[Object.keys(el).find((k) => k.startsWith('__reactFiber$'))]; f && !player; f = f.return) player = f.memoizedProps?.mediaPlayerInstance;
      return player.getSyncTime();
    });
    const sent = (await chatIDs(page)).slice(-5);
    const off = sent.map((t) => Math.abs(t - shown) / 1000);
    check('chat follows the video', sent.length > 0 && Math.max(...off) < 60, `${sent.length} messages, up to ${Math.max(...off).toFixed(0)}s off`);
  }
  if (!unlisted) {
    const now = await chatLines();
    check('live chat hidden while rewound', !log.some((line) => now.includes(line)), `${now.length} lines`);
  }
  await page.mouse.move(610, 410);
  await shot(page, `${channel}-rewound`);
  await page.click(pill);
  await page.waitForSelector('#pp-pill:not(.rewound)', { state: 'attached', timeout: 180_000 });
  check('back to live', (await resumes(page)).moved > 2, `pill ${await page.textContent(pill)}`);
  const now = await chatLines();
  check('chat log kept', log.every((line) => now.includes(line)), `${log.length} lines from before the rewind`);
  await closePage(page);
}

async function testVod(browser, { id, offset }) {
  const levels = {};
  for (const userscript of [false, true]) {
    const page = await newPage(browser, { userscript });
    const got = new Set();
    page.context().on('response', (r) => {
      const m = /\/\d+-(unmuted|muted)\.(ts|mp4)/.exec(r.url());
      if (m && r.ok()) got.add(m[1]);
    });
    await page.goto(`https://www.twitch.tv/videos/${id}?t=${offset + 20}s`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(15_000);
    levels[userscript] = await page.evaluate(async () => {
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      ctx.createMediaStreamSource(document.querySelector('[data-a-target="video-player"] video').captureStream()).connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      let peak = 0;
      for (let i = 0; i < 50; i++) {
        await new Promise((r) => setTimeout(r, 100));
        analyser.getFloatTimeDomainData(buf);
        peak = Math.max(peak, ...buf.map(Math.abs));
      }
      return peak;
    });
    if (userscript) check('muted parts marked', await page.locator('#pp-muted > i.recovered').count() > 0);
    await page.mouse.move(600, 400);
    await shot(page, `vod-${userscript ? 'on' : 'off'}`);
    console.log(`       userscript ${userscript ? 'on ' : 'off'}: peak ${levels[userscript].toFixed(4)}, segments ${[...got]}`);
    await closePage(page);
  }
  check('muted VOD audio restored', levels.false < 0.001 && levels.true > 0.001, `${id} at ${offset + 20}s`);
}

(async () => {
  const picked = await pickTargets();
  const channel = process.argv[2] ?? picked.channel;
  const vodID = process.argv[3];
  const browser = CDP ? await chromium.connectOverCDP(CDP) : await chromium.launch({
    channel: 'chrome',
    args: ['--autoplay-policy=no-user-gesture-required'],
  });
  const runs = (part) => !process.env.PART || process.env.PART === part;
  if (runs('live')) await testLive(browser, channel);
  if (runs('hidden') && picked.hidden) await testLive(browser, picked.hidden, { unlisted: true });
  if (!runs('vod')); // not asked for
  else if (vodID || picked.vod) await testVod(browser, vodID ? { id: vodID, offset: Number(process.argv[4] ?? 0) } : picked.vod);
  else console.log('SKIP  muted VOD audio: no recoverable VOD among the top streams');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
