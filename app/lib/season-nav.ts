// 卓ヘッダのシーズン切り替え（|< << < [シーズン] > >> >|）のリンク先。
//
// 外交画面（チャット）と命令画面を、時間の順に 1 列に並べる：
//   開戦前夜 外交 → 開戦前夜 命令 → 1901春 外交 → 1901春 命令 → … → 感想戦 外交 → 感想戦 命令
// - < >：この列の 1 つ前・1 つ後（外交と命令が交互に入れ替わる）
// - << >>：同じ画面のまま 1 つ前・1 つ後のシーズン
// - |< >|：同じ画面のまま開戦前夜・最新のシーズン
// 行き先がないボタンと、行き先が |< >| と同じになる << >> は押せない（null）

/** シーズンを切り替えるページの種類 */
export type SeasonPageKind = "chat" | "orders" | "calendar";

/** 前後のシーズンへのリンク先。押せないボタンは null */
export interface SeasonNav {
  /** |<：開戦前夜（同じ画面） */
  first: string | null;
  /** <<：1 つ前のシーズン（同じ画面） */
  prev: string | null;
  /** <：外交と命令の列の 1 つ前。カレンダーでは出さない（undefined） */
  prevStep?: string | null;
  /** >：外交と命令の列の 1 つ後。カレンダーでは出さない（undefined） */
  nextStep?: string | null;
  /** >>：1 つ後のシーズン（同じ画面） */
  next: string | null;
  /** >|：最新のシーズン（同じ画面） */
  latest: string | null;
}

export interface SeasonNavInput {
  gameUuid: string;
  kind: SeasonPageKind;
  /** これまでのシーズン（古い順） */
  seasons: string[];
  /** 見ているシーズン */
  season: string;
  /** 今のページのパス（同じ画面のまま移るときに使う。チャンネルを開いていれば同じチャンネルのまま） */
  pathname: string;
  /** 今のページのクエリ（同じ画面のまま移るときに引き継ぐ） */
  search: string;
  /** 命令画面を開けるか（開始前は開けない） */
  ordersEnabled: boolean;
}

export const buildSeasonNav = ({
  gameUuid,
  kind,
  seasons,
  season,
  pathname,
  search,
  ordersEnabled,
}: SeasonNavInput): SeasonNav | undefined => {
  const index = seasons.indexOf(season);
  if (index < 0) return undefined;
  const latestIndex = seasons.length - 1;

  /** i 番目のシーズンの、path のページ（最新のシーズンは ?season= を付けない） */
  const href = (i: number, path: string, query: string) => {
    const params = new URLSearchParams(query);
    if (i === latestIndex) params.delete("season");
    else params.set("season", seasons[i]);
    const q = params.toString();
    return `${path}${q ? `?${q}` : ""}`;
  };
  const same = (i: number) => href(i, pathname, search);
  // 外交と命令をまたぐときは、シーズンだけを引き継ぐ（チャットのフィルタなどは持ち越さない）
  const chat = (i: number) => href(i, `/games/${gameUuid}/chat`, "");
  const orders = (i: number) =>
    ordersEnabled ? href(i, `/games/${gameUuid}/orders`, "") : null;

  const nav: SeasonNav = {
    first: index > 0 ? same(0) : null,
    // 1 つ前が開戦前夜なら |< と同じなので押せない
    prev: index - 1 > 0 ? same(index - 1) : null,
    // 1 つ後が最新なら >| と同じなので押せない
    next: index + 1 < latestIndex ? same(index + 1) : null,
    latest: index < latestIndex ? same(latestIndex) : null,
  };
  if (kind === "chat") {
    nav.prevStep = index > 0 ? orders(index - 1) : null;
    nav.nextStep = orders(index);
  } else if (kind === "orders") {
    nav.prevStep = chat(index);
    nav.nextStep = index < latestIndex ? chat(index + 1) : null;
  }
  return nav;
};
