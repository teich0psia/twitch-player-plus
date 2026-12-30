# Twitch Player Plus

English | [日本語](README.ja.md)

A single-file userscript (no dependencies) for the Twitch web player. It lets you rewind live streams with synced chat and seek bar previews, resume after pausing, track and catch up on latency, and recover muted VOD audio.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Open [`twitch-player-plus.user.js`](https://raw.githubusercontent.com/teich0psia/twitch-player-plus/main/twitch-player-plus.user.js) and confirm installation. Updates happen automatically.
3. Reload Twitch. If you use Tampermonkey in Chrome, turn on **Allow User Scripts** on its extension details page.

Works in Chrome and Firefox.

## Features

| Feature | What it does |
| --- | --- |
| Live rewind seek bar | Enables Twitch's own Stream Rewind bar on live streams, including chapters and the "Live" button. Works on channels that keep VODs private or subscriber-only. |
| Seek bar previews | Shows a frame from that moment in the stream when you hover over the seek bar. |
| Synced chat while rewound | Plays recorded messages in Twitch's own chat in step with the video, so FrankerFaceZ, 7TV, and BetterTTV emotes keep working. |
| Resume after a pause | When you resume after pausing for 20 seconds or more, playback continues from where you paused. |
| Latency indicator | Shows how far behind the broadcaster you are (live or rewound) at the bottom-left of the player. Click it to catch up or return to live. When playback drifts behind, it speeds up slightly (1.03x) until caught up. |
| Muted VOD audio recovery | Plays the original audio for muted parts while Twitch still has it. On the seek bar, green sections have audio back and red sections stay silent. |

## Settings

Right-click the latency indicator to turn each option on or off:

- Automatic catch-up when playback drifts behind
- Chat syncing while rewound
- Seek bar previews

## Limits

- The seek bar requires a Twitch login and a stream that Twitch records.
- The recording runs about 20 seconds behind live, so pauses shorter than that return to the live edge.
- Channels with private VODs have no recorded chat, so live chat stays visible while rewound.
- Previews show one frame every 10 seconds and require a browser with WebCodecs support.
- Muted audio can only be recovered while the original files still exist on Twitch.

## Compatibility

Works in Chrome and Firefox. The automated tests run in Chrome, where it has also been tested alongside FrankerFaceZ, [vaft](https://github.com/ryanbr/TwitchAdSolutions), and [TwitchAdBlock](https://github.com/scamorza/TwitchAdBlock).

## Interface languages

The interface follows Twitch's language setting and falls back to English for other languages:

English, 日本語, 한국어, 简体中文, 繁體中文, Español, Português, Français, Deutsch, Русский.

## Development

```bash
npm install
npm run check   # syntax check
npm run smoke   # drives the real Twitch site in headless Chrome
```

## Credits

The feature set is inspired by [XtraPlus](https://github.com/razeNFR/XtraPlus). No code was taken from it.

Parts of the seek bar previews are adapted from [Twitch Rewind](https://github.com/Alban1911/TwitchRewind) by Alban1911 (MIT).

## License

[MIT](LICENSE)
