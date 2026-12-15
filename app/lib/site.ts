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

/**
 * 卓の下のページのタイトル（例: "#001 卓情報 | Diplomacy MOE"）。
 * タブがいくつも並んでも見分けられるよう、卓番号を先頭に出す（採番前の卓は付けない）
 * @param matches meta の引数の matches
 * @param name ページの名前（"卓情報" など）
 */
export const gamePageTitle = (
  matches: ReadonlyArray<{ id: string; loaderData?: unknown } | undefined>,
  name: string,
) => {
  const data = matches.find((m) => m?.id === GAME_ROUTE_ID)?.loaderData as
    { numberLabel?: string | null } | undefined;
  const numberLabel = data?.numberLabel;
  return `${numberLabel ? `${numberLabel} ` : ""}${name} | ${SITE_NAME}`;
};
