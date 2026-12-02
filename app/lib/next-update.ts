import type { GameRegulation } from "~/lib/game";

// 卓主が変える次回更新時刻の計算（日時はすべて JST の "YYYY-MM-DD HH:mm"）。
// サーバーの決まり（PUT /admin/games/:game_uuid/next-update-at）：
// - 分は 5 分刻み
// - 変更後が「現在時刻 + 30 分」以前ならエラー（延長でも前倒しでも）

const MINUTE = 60 * 1000;
const JST_OFFSET = 9 * 60 * MINUTE;

/** "YYYY-MM-DD HH:mm"（JST）→ ミリ秒 */
export const jstToMs = (value: string) => {
  const [date, time] = value.split(" ");
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  return Date.UTC(y, mo - 1, d, h, mi) - JST_OFFSET;
};

/** ミリ秒 → "YYYY-MM-DD HH:mm"（JST） */
export const msToJst = (ms: number) => {
  const d = new Date(ms + JST_OFFSET);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};

/** 変更後にできる、いちばん早い次回更新時刻（現在時刻 + 30 分より後の、5 分刻みの時刻） */
export const earliestNextUpdate = (nowMs: number) => {
  const step = 5 * MINUTE;
  return msToJst(Math.floor((nowMs + 30 * MINUTE) / step) * step + step);
};

/** 分が 5 分刻みか */
export const isFiveMinuteStep = (value: string) => Number(value.slice(-2)) % 5 === 0;

/** 時刻を保ったまま、日付を days 日ずらす */
export const shiftDays = (value: string, days: number) =>
  msToJst(jstToMs(value) + days * 24 * 60 * MINUTE);

/** 卓のふだんのメインフェイズの長さ（分）。短期は 30 分、通常（24h 卓）は 24 時間 */
export const typicalMainMinutes = (regulation: Pick<GameRegulation, "duration_type">) =>
  regulation.duration_type === "short" ? 30 : 24 * 60;

/** 2 つの時刻のあいだの長さ（分） */
export const minutesBetween = (from: string, to: string) =>
  Math.round((jstToMs(to) - jstToMs(from)) / MINUTE);

/** 長さの表示（"3 時間"、"30 分"、"2 時間 30 分"） */
export const durationLabel = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} 分`;
  return m === 0 ? `${h} 時間` : `${h} 時間 ${m} 分`;
};

/**
 * 次のメインフェイズが、ふだんの長さの半分より短くなるか。
 * 通常・定時進行の卓で、日付をまたがずに期限を動かすと起きる
 */
export const isShortened = (
  nextUpdateAt: string,
  followingUpdateAt: string,
  regulation: Pick<GameRegulation, "duration_type">,
) => minutesBetween(nextUpdateAt, followingUpdateAt) < typicalMainMinutes(regulation) / 2;
