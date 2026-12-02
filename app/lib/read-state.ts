import { useEffect, useMemo, useState } from "react";

// チャットの既読の位置。サーバーにユーザー × 卓ごとに持つ（GET / PUT /games/{uuid}/read-state）。
// - チャンネルごとに「最後に読んだ発言の ID」を覚える。発言の ID は時刻順に並ぶ UUID v7 なので、
//   文字列の大小で新しいかどうかが分かる
// - 初めてその卓を開いたときは、その時点の発言をすべて既読にする（since。ローダーで記録する）。
//   覚えていないチャンネル（あとからできたグループチャンネルなど）は since より新しい発言を未読にする
// - 読んだときは、手元の位置を先に進めて未読の印をすぐ消し、サーバーへは後ろで送る
//   （ページ全体を読み直さない）。ほかの端末で読んだときは SSE の read_state で読み直す

/** 既読の位置（GET /games/{uuid}/read-state） */
export interface ReadState {
  /** 初めて開いた時点の最新の発言（これ以前はすべて既読）。未記録は null、発言がなかったときは "" */
  since: string | null;
  /** チャンネルごとの最後に読んだ発言 */
  channels: Record<string, string>;
}

/** 既読の位置が変わったことを、同じ画面のほかの部品（タブバーの印など）に知らせるイベント */
const CHANGE_EVENT = "moe3:read-state-change";

/**
 * 手元で知っている既読の位置（卓 × 見ている人ごと）。
 * サーバーから読んだ値と、手元で読んだ位置を、新しいほうを取って合わせる（戻ることはない）
 */
const store = new Map<string, ReadState>();
const storeKey = (gameUuid: string, viewer: string) => `${gameUuid}:${viewer}`;

/** 新しいほうの ID */
const newer = (a: string | undefined, b: string) => (a != null && a > b ? a : b);

/** 2 つの既読の位置を、新しいほうを取って合わせる */
export const mergeReadState = (a: ReadState | undefined, b: ReadState): ReadState => {
  if (!a) return b;
  const channels = { ...a.channels };
  for (const [id, uuid] of Object.entries(b.channels))
    channels[id] = newer(channels[id], uuid);
  return { since: a.since ?? b.since, channels };
};

const update = (gameUuid: string, viewer: string, state: ReadState) => {
  const key = storeKey(gameUuid, viewer);
  store.set(key, mergeReadState(store.get(key), state));
  if (typeof window !== "undefined")
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: key }));
};

/** チャンネルごとの未読の数（未読がなければ含めない）。since が未記録なら数えない */
export const countUnread = (
  state: ReadState | null | undefined,
  candidates: Record<string, string[]>,
) => {
  if (state?.since == null) return {};
  const counts: Record<string, number> = {};
  for (const [channelId, ids] of Object.entries(candidates)) {
    const readUpTo = state.channels[channelId] ?? state.since;
    const n = ids.filter((id) => id > readUpTo).length;
    if (n > 0) counts[channelId] = n;
  }
  return counts;
};

/**
 * チャンネルの既読の位置（最後に読んだ発言の ID。覚えていないチャンネルは since）。分からなければ null。
 * 手元で読んだ位置と、ローダーでサーバーから読んだ位置の、新しいほうを使う
 */
export const readPositionOf = (
  gameUuid: string,
  viewer: string,
  channelId: string,
  serverState: ReadState | null,
): string | null => {
  const local = store.get(storeKey(gameUuid, viewer));
  const state = serverState ? mergeReadState(local, serverState) : local;
  if (state?.since == null) return null;
  return state.channels[channelId] ?? state.since;
};

/** 既読の位置の API を中継するリソースルート */
const resourcePath = (gameUuid: string) =>
  `/api/games/${encodeURIComponent(gameUuid)}/read-state`;

/**
 * チャンネルをここまで読んだ（戻ることはない）。
 * 手元の位置をすぐ進め、サーバーへは後ろで送る（失敗しても、次に読んだときにまた送る）
 */
export const markChannelRead = (
  gameUuid: string,
  viewer: string,
  channelId: string,
  messageUuid: string,
) => {
  const current = store.get(storeKey(gameUuid, viewer));
  const known = current?.channels[channelId];
  if (known != null && known >= messageUuid) return;
  update(gameUuid, viewer, {
    since: current?.since ?? null,
    channels: { [channelId]: messageUuid },
  });
  void fetch(resourcePath(gameUuid), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ channelId, messageUuid }),
    keepalive: true,
  }).catch(() => {});
};

/** サーバーから既読の位置を読み直す（SSE の read_state を受けたとき） */
export const reloadReadState = async (gameUuid: string, viewer: string) => {
  try {
    const res = await fetch(resourcePath(gameUuid));
    if (!res.ok) return;
    const state = (await res.json()) as ReadState | null;
    if (state) update(gameUuid, viewer, state);
  } catch {
    // 読めなければ、次に画面を読み直したときに合う
  }
};

/** 以前ブラウザ（localStorage）に持っていた既読の位置を消す（サーバーに移したので使わない） */
const clearLegacyStorage = () => {
  try {
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const key = window.localStorage.key(i);
      if (key?.startsWith("moe3:read:")) window.localStorage.removeItem(key);
    }
  } catch {
    // 読めない環境では何もしない
  }
};
let legacyCleared = false;

/**
 * チャンネルごとの未読の数。既読の位置が変わったら（ほかの部品で読んだとき・ほかの端末で読んだときも）数え直す
 * @param viewer 見ている人（視点変更で変わる。既読の位置はその人のもの）
 * @param serverState ローダーでサーバーから読んだ既読の位置（ログインしていなければ null）
 */
export const useUnreadCounts = (
  gameUuid: string,
  viewer: string | null,
  candidates: Record<string, string[]> | null,
  serverState: ReadState | null,
) => {
  const key = viewer == null ? null : storeKey(gameUuid, viewer);
  // 手元の位置が変わったら数え直すための目印
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!legacyCleared) {
      legacyCleared = true;
      clearLegacyStorage();
    }
  }, []);

  // サーバーから読んだ値を、手元の位置に合わせる
  useEffect(() => {
    if (viewer != null && serverState) update(gameUuid, viewer, serverState);
  }, [gameUuid, viewer, serverState]);

  useEffect(() => {
    if (key == null) return;
    const onChange = (e: Event) => {
      if ((e as CustomEvent<string>).detail === key) setVersion((v) => v + 1);
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CHANGE_EVENT, onChange);
  }, [key]);

  // サーバーで描くときも、ローダーの値で数える（手元の値があれば、新しいほうを取る）
  const candidatesKey = JSON.stringify(candidates);
  return useMemo(() => {
    if (!candidates || !serverState || key == null) return {};
    return countUnread(mergeReadState(store.get(key), serverState), candidates);
    // candidates は中身（candidatesKey）で比べる。version は手元の位置が変わった目印
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidatesKey, serverState, key, version]);
};
