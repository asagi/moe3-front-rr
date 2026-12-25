import { listGames } from "~/lib/api.server";
import type { GameSummary } from "~/lib/game";
import { buildSitemap } from "~/lib/sitemap";

/** 一覧の API で 1 回に取れる最大の件数 */
const PER_PAGE = 100;

/** 終了した卓（感想戦中・クローズ済み）をすべて取得する */
const listClosedGames = async () => {
  const games: GameSummary[] = [];
  for (let page = 1; ; page++) {
    const res = await listGames({ status: "closed", page, per_page: PER_PAGE });
    games.push(...res.games);
    if (res.games.length === 0 || games.length >= res.total) return games;
  }
};

/**
 * サイトマップ。公開ページと、終了した卓の各シーズンのページを載せる。
 * 卓を取得できないときは、卓が消えたと検索エンジンに受け取られないよう、欠けた内容でなく 503 を返す
 */
export async function loader() {
  try {
    return new Response(buildSitemap(await listClosedGames()), {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (e) {
    console.error("サイトマップに載せる卓の取得に失敗しました", e);
    return new Response("Service Unavailable", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
