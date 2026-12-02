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
