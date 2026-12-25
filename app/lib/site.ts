import { isOffGameSeason, seasonLabel } from "~/lib/game";

/** 本番のサイトの URL（OGP の画像など、完全な URL が必要なところで使う） */
export const SITE_URL = "https://diplomacy.moe";

export const SITE_NAME = "Diplomacy MOE";

export const SITE_DESCRIPTION =
  "ボードゲーム「ディプロマシー」をオンラインで遊べるサイト";

/**
 * X・Discord などにリンクを貼ったときのカード（OGP と X カード）の meta。
 * 画像は public/og-image.png（1200×630。トップページの地図にタイトルと「あなたは、誰を信じる？」を重ねたもの）
 * @param path そのページのパス（"/" など）
 */
export const shareCardMeta = ({
  title,
  description = SITE_DESCRIPTION,
  path,
}: {
  title: string;
  description?: string;
  path: string;
}) => [
  { property: "og:title", content: title },
  { property: "og:description", content: description },
  { property: "og:image", content: `${SITE_URL}/og-image.png` },
  { property: "og:image:width", content: "1200" },
  { property: "og:image:height", content: "630" },
  { property: "og:url", content: `${SITE_URL}${path}` },
  { property: "og:type", content: "website" },
  { property: "og:site_name", content: SITE_NAME },
  { property: "og:locale", content: "ja_JP" },
  { name: "twitter:card", content: "summary_large_image" },
];

/** 卓のルート（routes/games.$gameUuid）の id。卓の下のページの meta で、卓番号を取るのに使う */
const GAME_ROUTE_ID = "routes/games.$gameUuid";

type MetaMatches = ReadonlyArray<
  { id: string; loaderData?: unknown } | undefined
>;

/** 卓のルートの loader の結果のうち、meta で使うもの */
interface GameMetaData {
  numberLabel?: string | null;
  /** 表示しているシーズン（"1901s" など） */
  season?: string | null;
  /** 終了した卓だけ。finalSeason は最後に遊んだシーズン */
  record?: { name: string; finalSeason: string | null } | null;
}

const gameMetaData = (matches: MetaMatches) =>
  matches.find((m) => m?.id === GAME_ROUTE_ID)?.loaderData as
    GameMetaData | undefined;

/**
 * 卓の下のページのタイトル（例: "#001 卓情報 | Diplomacy MOE"）。
 * タブがいくつも並んでも見分けられるよう、卓番号を先頭に出す（採番前の卓は付けない）
 * @param matches meta の引数の matches
 * @param name ページの名前（"卓情報" など）
 */
export const gamePageTitle = (
  matches: MetaMatches,
  name: string,
) => {
  const numberLabel = gameMetaData(matches)?.numberLabel;
  return `${numberLabel ? `${numberLabel} ` : ""}${name} | ${SITE_NAME}`;
};

/** 終了した卓の記録として、検索結果に載せるページ */
export type GameRecordPage = "info" | "calendar" | "chat" | "orders";

/** 終了した卓のページの名前と、そのページに何が載っているか */
const recordPageText = (
  page: GameRecordPage,
  season: string | null,
): { name: string; content: string } | null => {
  if (page === "info")
    return { name: "卓情報", content: "参加者と担当国、レギュレーション" };
  if (page === "calendar")
    return { name: "カレンダー", content: "全シーズンの外交ログの目次" };
  if (season == null) return null;
  const label = seasonLabel(season);
  if (page === "chat") {
    const name = `${label}の${isOffGameSeason(season) ? "チャットログ" : "外交ログ"}`;
    return { name, content: name };
  }
  if (season === "ready")
    return { name: "初期配置", content: "開戦前夜の初期配置の地図" };
  if (season === "debrief")
    return { name: "最終盤面", content: "最終盤面の地図と各国の補給都市数" };
  return {
    name: `${label}の命令と結果`,
    content: `${label}の全軍の命令と結果、各国の補給都市数`,
  };
};

/**
 * 卓の下のページの meta。
 * 終了した卓は検索結果に載るので、シーズンの入ったタイトルと description を付ける
 * （例: "#001 1901 年春の外交ログ | Diplomacy MOE"）。それ以外の卓はページの名前だけ
 * @param name 終了した卓でないときのページの名前
 */
export const gamePageMeta = (
  matches: MetaMatches,
  page: GameRecordPage,
  name: string,
) => {
  const data = gameMetaData(matches);
  const text = data?.record && recordPageText(page, data.season ?? null);
  if (!data?.record || !text) return [{ title: gamePageTitle(matches, name) }];
  const { name: gameName, finalSeason } = data.record;
  const ending = finalSeason ? `（${seasonLabel(finalSeason)}に終了）` : "";
  return [
    { title: gamePageTitle(matches, text.name) },
    {
      name: "description",
      content: `ボードゲーム「ディプロマシー」のオンライン対戦の記録。${gameName}${ending}、${text.content}。`,
    },
  ];
};
