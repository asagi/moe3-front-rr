# 撤退・調整フェイズの命令画面のメッセージに改行を入れる（軽微）

命令画面のシステムメッセージ枠（`OrderSystemMessage`）の、撤退・調整フェイズの文言が 1 行に続いていて読みにくい。
「〜フェイズです。」のあとで改行する。

```text
撤退フェイズです。
12 月 3 日 (木) 23:00 までに命令を確定してください
```

---

## 対象

`app/lib/orders.ts` の `orderSystemMessage` が返す文言のうち、`${sub}です。` に続きがあるもの（3 つ）。

- `${sub}です。${deadline} までに命令を確定してください`
- `${sub}です。あなたの国は操作がありません。ほかの国の操作が終わるまでお待ちください`
- `${sub}です。次回更新は ${deadline} です`

メインフェイズの「次回更新は 〜 です」と、続きのない「〜フェイズです」は変えない。

## やり方

- 文言の `です。` のあとに `\n` を入れ、`.systemMessage`（`Orders.module.css`）に `white-space: pre-line` を足す。
- `orderSystemMessage` のテストと、`OrderSystemMessage` の stories の文言を合わせて直す。
