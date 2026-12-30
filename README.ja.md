# Twitch Player Plus

[English](README.md) | 日本語

Twitch の配信を巻き戻せるようにするユーザースクリプトです。チャットの同期やシークバーのプレビュー、遅延の表示と自動追いつき、ミュート部分の音声復元も備えています。ファイルは1つだけで、依存ライブラリはありません。

## インストール

1. [Tampermonkey](https://www.tampermonkey.net/) または [Violentmonkey](https://violentmonkey.github.io/) をブラウザに追加します。
2. [`twitch-player-plus.user.js`](https://raw.githubusercontent.com/teich0psia/twitch-player-plus/main/twitch-player-plus.user.js) を開き、インストールを確定します。以降の更新は自動です。
3. Twitch を再読み込みします。Chrome で Tampermonkey を使う場合は、拡張機能の詳細画面で「ユーザー スクリプトを許可する」もオンにします。

Chrome と Firefox で動作を確認しています。

## 機能

| 機能 | 内容 |
| --- | --- |
| 配信中の巻き戻し | Twitch 公式の巻き戻し用シークバーを配信中に使えるようにします。チャプターと「ライブ」ボタンも利用できます。アーカイブを非公開やサブスク限定にしているチャンネルでも動きます。 |
| シークバーのプレビュー | シークバーにカーソルを合わせると、その時点の画面を表示します。 |
| 巻き戻し中のチャット同期 | 録画のコメントを Twitch のチャット欄へ映像に合わせて流します。FrankerFaceZ、7TV、BetterTTV のエモートもそのまま表示されます。 |
| 一時停止した場所からの再開 | 20秒以上止めてから再生すると、止めた位置の続きから始まります。 |
| 遅延の表示と追いつき | 実際の配信からどれだけ遅れているかを、ライブ中も巻き戻し中もプレイヤーの左下に出します。クリックすると追いつき、巻き戻し中ならライブに戻ります。遅れが広がったときは、追いつくまで再生速度を少し（1.03倍）上げます。 |
| ミュート部分の音声復元 | Twitch に元の音声が残っていれば、それを再生します。シークバーでは、音声が戻った部分が緑、無音のままの部分が赤で示されます。 |

## 設定

プレイヤー左下の遅延の表示を右クリックすると、次の3項目を個別にオン・オフできます。

- 遅れが広がったときの自動追いつき
- 巻き戻し中のチャット同期
- シークバーのプレビュー

## 制限

- シークバーを使うには、Twitch へのログインと、Twitch 側で配信が録画されていることが必要です。
- 録画は実際の配信より約20秒遅れています。それより短い一時停止では、ライブの最新位置に戻ります。
- アーカイブを非公開にしているチャンネルには録画のコメントがないため、巻き戻し中もチャットはライブのまま流れます。
- プレビューは10秒ごとに1枚で、WebCodecs に対応したブラウザが必要です。
- ミュート部分の音声は、元のファイルが Twitch に残っている間だけ復元できます。

## 動作確認済みの環境

Chrome と Firefox で動作を確認しています。自動テストは Chrome で行い、FrankerFaceZ および広告ブロッカーの [vaft](https://github.com/ryanbr/TwitchAdSolutions)、[TwitchAdBlock](https://github.com/scamorza/TwitchAdBlock) との併用も Chrome で確認しています。

## 表示言語

Twitch の言語設定に合わせて切り替わります。対象外の言語では英語になります。

英語、日本語、韓国語、中国語（簡体字・繁体字）、スペイン語、ポルトガル語、フランス語、ドイツ語、ロシア語

## 開発

```bash
npm install
npm run check   # 構文チェック
npm run smoke   # ヘッドレス Chrome で実際の Twitch を操作するテスト
```

## クレジット

機能構成は [XtraPlus](https://github.com/razeNFR/XtraPlus) を参考にしました。コードは流用していません。

シークバーのプレビューの一部は、Alban1911 の [Twitch Rewind](https://github.com/Alban1911/TwitchRewind)（MIT）のコードを改変して使っています。

## ライセンス

[MIT](LICENSE)
