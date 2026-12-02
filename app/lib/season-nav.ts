// 卓ヘッダのシーズン切り替え（|< << < [シーズン] > >> >|）のリンク先。
//
// 外交画面（チャット）と命令画面を、時間の順に 1 列に並べる：
//   開戦前夜 外交 → 開戦前夜 命令 → 1901春 外交 → 1901春 命令 → … → 感想戦 外交 → 感想戦 命令
// - < >：この列の 1 つ前・1 つ後（外交と命令が交互に入れ替わる）
// - << >>：同じ画面のまま 1 つ前・1 つ後のシーズン
// カレンダーには出さない（シーズンはカレンダーそのものから選ぶ）。
// - |< >|：同じ画面のまま開戦前夜・最新のシーズン。
//   ただし外交と命令の画面の >| は、最新のフェイズですることの画面にする：
//   撤退・調整フェイズなら最新のシーズンの命令画面、それ以外は最新のシーズンの
//   外交の入口（オープンチャンネル。書き込めないときと第三者はログビューアー）。
//   外交と命令の画面の > >> も、行き先が最新のシーズンなら >| と同じ行き先にする
//   （最新のシーズンの、>| でない方の画面は、タブバーからだけ開く）。
//   最新のシーズンの命令画面では、>| は押せない。< で最新のシーズンの外交に移るときも外交の入口へ。
//   命令画面の |< は、開戦前夜の外交（オープンチャンネル。終わっていればログビューアー）にする
// 行き先がないボタン、今のページと同じところへ行くボタン、
// 行き先が |< と同じになる << は押せない（null。>> は >| と同じ行き先でも押せる）。
// 今のページと同じかは、パスとシーズンだけで比べる（フィルタなどのクエリの違いは見ない）

/** シーズンを切り替えるページの種類 */
export type SeasonPageKind = "chat" | "orders" | "calendar";

/** 前後のシーズンへのリンク先。押せないボタンは null */
export interface SeasonNav {
  /** |<：開戦前夜（同じ画面） */
  first: string | null;
  /** <<：1 つ前のシーズン（同じ画面） */
  prev: string | null;
  /** <：外交と命令の列の 1 つ前 */
  prevStep?: string | null;
  /** >：外交と命令の列の 1 つ後 */
  nextStep?: string | null;
  /** >>：1 つ後のシーズン（同じ画面） */
  next: string | null;
  /** >|：最新のシーズン（同じ画面。外交と命令の画面からは、最新のフェイズですることの画面） */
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
  /** 最新のフェイズが撤退・調整フェイズか（進行中の卓のみ。>| を命令画面にする） */
  latestIsOrders: boolean;
  /** 最新のシーズンの外交の入口（オープンチャンネルかログビューアー。クエリなし） */
  latestChatPath: string;
}

export const buildSeasonNav = ({
  gameUuid,
  kind,
  seasons,
  season,
  pathname,
  search,
  ordersEnabled,
  latestIsOrders,
  latestChatPath,
}: SeasonNavInput): SeasonNav | undefined => {
  // カレンダーはシーズンをカレンダーから選ぶので、シーズンの切り替えを出さない
  if (kind === "calendar") return undefined;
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
  // 外交と命令をまたぐときは、シーズンだけを引き継ぐ（チャットのフィルタなどは持ち越さない）。
  // 最新のシーズンの外交は、外交の入口（オープンチャンネルかログビューアー）
  const chat = (i: number) =>
    i === latestIndex ? latestChatPath : href(i, `/games/${gameUuid}/chat`, "");
  const orders = (i: number) =>
    ordersEnabled ? href(i, `/games/${gameUuid}/orders`, "") : null;

  /** 行き先の場所（パスとシーズン。フィルタなどのクエリは見ない） */
  const placeOf = (to: string) => {
    const url = new URL(to, "http://x");
    return `${url.pathname}?${url.searchParams.get("season") ?? ""}`;
  };
  const here = placeOf(same(index));
  /** 今のページと同じところへ行くなら押せない */
  const elsewhere = (to: string | null) =>
    to != null && placeOf(to) === here ? null : to;
  // 外交と命令の画面では、最新のシーズンへはフェイズですることの画面に行く
  const latestTarget =
    latestIsOrders && ordersEnabled ? orders(latestIndex) : latestChatPath;
  /** > >> は、行き先が最新のシーズンなら >| と同じ行き先にする */
  const forward = (i: number, to: string | null) =>
    i === latestIndex ? latestTarget : to;
  // 命令画面の |< は、開戦前夜の命令画面でなく外交へ
  const first = elsewhere(kind === "orders" ? chat(0) : same(0));
  // 最新のシーズンの命令画面（メインフェイズではタブバーから開く）では、>| は押せない
  const latest =
    kind === "orders" && index === latestIndex ? null : elsewhere(latestTarget);
  /** |< と同じところへ行くなら押せない */
  const notFirst = (to: string | null) => (to === first ? null : to);
  const nav: SeasonNav = {
    first,
    prev: index > 0 ? notFirst(same(index - 1)) : null,
    next:
      index < latestIndex
        ? elsewhere(forward(index + 1, same(index + 1)))
        : null,
    latest,
  };
  if (kind === "chat") {
    nav.prevStep = index > 0 ? orders(index - 1) : null;
    nav.nextStep = elsewhere(forward(index, orders(index)));
  } else {
    nav.prevStep = chat(index);
    nav.nextStep =
      index < latestIndex
        ? elsewhere(forward(index + 1, chat(index + 1)))
        : null;
  }
  return nav;
};
