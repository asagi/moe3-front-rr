import { describe, expect, it } from "vitest";
import { gamePageMeta, gamePageTitle } from "~/lib/site";

const gameMatch = (numberLabel: string | null) => ({
  id: "routes/games.$gameUuid",
  loaderData: { numberLabel },
});

describe("gamePageTitle", () => {
  it("卓番号を先頭に付ける", () => {
    expect(gamePageTitle([{ id: "root" }, gameMatch("#001")], "卓情報")).toBe(
      "#001 卓情報 | Diplomacy MOE",
    );
  });

  it("採番前の卓や卓のデータがないときは付けない", () => {
    expect(gamePageTitle([gameMatch(null)], "卓情報")).toBe(
      "卓情報 | Diplomacy MOE",
    );
    expect(gamePageTitle([{ id: "root" }], "命令")).toBe(
      "命令 | Diplomacy MOE",
    );
  });
});

describe("gamePageMeta", () => {
  const matches = (season: string | null, finalSeason: string | null = "1909f") => [
    {
      id: "routes/games.$gameUuid",
      loaderData: {
        numberLabel: "#001",
        season,
        record: { name: "第 1 卓", finalSeason },
      },
    },
  ];
  const titleOf = (...args: Parameters<typeof gamePageMeta>) =>
    gamePageMeta(...args)[0].title;

  it("終了した卓は、シーズンの入ったタイトルと description を付ける", () => {
    expect(gamePageMeta(matches("1901s"), "chat", "チャットログ")).toEqual([
      { title: "#001 1901 年春の外交ログ | Diplomacy MOE" },
      {
        name: "description",
        content:
          "ボードゲーム「ディプロマシー」のオンライン対戦の記録。第 1 卓（1909 年秋に終了）、1901 年春の外交ログ。",
      },
    ]);
    expect(titleOf(matches("1901f"), "orders", "命令")).toBe(
      "#001 1901 年秋の命令と結果 | Diplomacy MOE",
    );
  });

  it("開戦前夜と感想戦は、外交や命令と呼ばない", () => {
    expect(titleOf(matches("debrief"), "chat", "チャットログ")).toBe(
      "#001 感想戦のチャットログ | Diplomacy MOE",
    );
    expect(titleOf(matches("ready"), "orders", "命令")).toBe(
      "#001 初期配置 | Diplomacy MOE",
    );
    expect(titleOf(matches("debrief"), "orders", "命令")).toBe(
      "#001 最終盤面 | Diplomacy MOE",
    );
  });

  it("終了していない卓は、ページの名前だけにする", () => {
    const playing = [
      {
        id: "routes/games.$gameUuid",
        loaderData: { numberLabel: "#002", season: "1901s", record: null },
      },
    ];
    expect(gamePageMeta(playing, "chat", "チャットログ")).toEqual([
      { title: "#002 チャットログ | Diplomacy MOE" },
    ]);
  });
});
