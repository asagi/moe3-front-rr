import { describe, expect, it } from "vitest";
import { gamePageTitle } from "~/lib/site";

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
