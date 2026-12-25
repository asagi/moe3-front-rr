import { describe, expect, it } from "vitest";
import { buildSitemap, closedGamePaths, seasonsUntil } from "~/lib/sitemap";

describe("seasonsUntil", () => {
  it("1901 年春から最終シーズンまでを古い順に返す", () => {
    expect(seasonsUntil("1902 年秋")).toEqual([
      "1901s",
      "1901f",
      "1902s",
      "1902f",
    ]);
    expect(seasonsUntil("1902 年春")).toEqual(["1901s", "1901f", "1902s"]);
  });

  it("最終シーズンがない・読めないときは空にする", () => {
    expect(seasonsUntil(null)).toEqual([]);
    expect(seasonsUntil("感想戦")).toEqual([]);
  });
});

describe("closedGamePaths", () => {
  it("カレンダーと、各シーズンの外交ログ・命令を載せる", () => {
    expect(
      closedGamePaths({ game_uuid: "g1", final_season: "1901 年春" }),
    ).toEqual([
      "/games/g1/calendar",
      "/games/g1/chat?season=ready",
      "/games/g1/chat?season=1901s",
      "/games/g1/orders?season=1901s",
      "/games/g1/chat",
      "/games/g1/orders",
    ]);
  });
});

describe("buildSitemap", () => {
  it("公開ページと終了した卓のページを、完全な URL で載せる", () => {
    const xml = buildSitemap([{ game_uuid: "g1", final_season: null }]);
    expect(xml).toContain("<loc>https://diplomacy.moe/rules</loc>");
    expect(xml).toContain("<loc>https://diplomacy.moe/games/g1/calendar</loc>");
  });
});
