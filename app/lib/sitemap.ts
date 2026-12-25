import type { GameSummary } from "~/lib/game";
import { SITE_URL } from "~/lib/site";

/** 巡回させたい公開ページ。ページを足したらここにも足す */
const STATIC_PATHS = [
  "/",
  "/games",
  "/games/closed",
  "/guide",
  "/rules",
  "/privacy",
];

/**
 * 最初の 1901 年春から最終シーズンまでのシーズン（"1901s" など、古い順）。
 * @param finalSeason 一覧の API の final_season（例: "1909 年秋"）。読めなければ空
 */
export const seasonsUntil = (finalSeason: string | null): string[] => {
  const m = /^(\d{4}) 年(春|秋)$/.exec(finalSeason ?? "");
  if (!m) return [];
  const lastYear = Number(m[1]);
  const seasons: string[] = [];
  for (let year = 1901; year <= lastYear; year++) {
    seasons.push(`${year}s`);
    if (year < lastYear || m[2] === "秋") seasons.push(`${year}f`);
  }
  return seasons;
};

/**
 * 終了した卓のページのうち、サイトマップに載せるもの（カレンダーと、各シーズンの外交ログ・命令）。
 * 感想戦は最新のシーズンなので、サイト内のリンクと同じく ?season= を付けない。
 * 開戦前夜の命令画面（初期配置）は、どの卓でも同じ内容なので載せない
 */
export const closedGamePaths = (
  game: Pick<GameSummary, "game_uuid" | "final_season">,
): string[] => {
  const base = `/games/${game.game_uuid}`;
  return [
    `${base}/calendar`,
    `${base}/chat?season=ready`,
    ...seasonsUntil(game.final_season).flatMap((season) => [
      `${base}/chat?season=${season}`,
      `${base}/orders?season=${season}`,
    ]),
    `${base}/chat`,
    `${base}/orders`,
  ];
};

/** サイトマップの XML。パスには XML で特別な意味を持つ文字（& など）を含めないこと */
export const buildSitemap = (
  closedGames: Pick<GameSummary, "game_uuid" | "final_season">[],
) =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...[...STATIC_PATHS, ...closedGames.flatMap(closedGamePaths)].map(
      (path) => `  <url><loc>${SITE_URL}${path}</loc></url>`,
    ),
    "</urlset>",
    "",
  ].join("\n");
