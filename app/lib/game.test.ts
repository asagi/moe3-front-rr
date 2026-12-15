import { describe, expect, it } from "vitest";
import { listSeasonOf, listStatusOf, ownerPhaseOf } from "~/lib/game";

describe("ownerPhaseOf", () => {
  it("募集中と開始待ちは開戦前夜として変えられる", () => {
    expect(ownerPhaseOf({ status: "preparing", phase_kind: "ready" })).toBe(
      "ready",
    );
    expect(ownerPhaseOf({ status: "ready", phase_kind: "ready" })).toBe(
      "ready",
    );
  });

  it("メインフェイズと感想戦は変えられる", () => {
    expect(ownerPhaseOf({ status: "in_progress", phase_kind: "main" })).toBe(
      "main",
    );
    expect(ownerPhaseOf({ status: "finished", phase_kind: "debrief" })).toBe(
      "debrief",
    );
  });

  it("撤退・調整フェイズと、閉じた・中止の卓は変えられない", () => {
    expect(
      ownerPhaseOf({ status: "in_progress", phase_kind: "retreat" }),
    ).toBeNull();
    expect(
      ownerPhaseOf({ status: "in_progress", phase_kind: "adjustment" }),
    ).toBeNull();
    expect(
      ownerPhaseOf({ status: "closed", phase_kind: "debrief" }),
    ).toBeNull();
    expect(ownerPhaseOf({ status: "aborted", phase_kind: "ready" })).toBeNull();
  });
});

describe("listStatusOf", () => {
  it("クローズした卓は勝敗を出す", () => {
    expect(listStatusOf({ status: "closed", result: "solo" })).toBe("solo");
    expect(listStatusOf({ status: "closed", result: "draw" })).toBe("draw");
  });

  it("勝敗が分からなければそのまま", () => {
    expect(listStatusOf({ status: "closed", result: null })).toBe("closed");
    expect(listStatusOf({ status: "solo", result: "solo" })).toBe("solo");
    expect(listStatusOf({ status: "in_progress", result: null })).toBe(
      "in_progress",
    );
  });
});

describe("listSeasonOf", () => {
  it("感想戦中は「感想戦」", () => {
    expect(
      listSeasonOf({
        status: "solo",
        season: null,
        final_season: "1905 年秋",
      }),
    ).toEqual({ term: "シーズン", value: "感想戦" });
    expect(
      listSeasonOf({ status: "draw", season: null, final_season: null }),
    ).toEqual({ term: "シーズン", value: "感想戦" });
  });

  it("クローズした卓は最終シーズン", () => {
    expect(
      listSeasonOf({
        status: "closed",
        season: null,
        final_season: "1905 年秋",
      }),
    ).toEqual({ term: "最終シーズン", value: "1905 年秋" });
    expect(
      listSeasonOf({ status: "closed", season: null, final_season: null }),
    ).toEqual({ term: "最終シーズン", value: "—" });
  });

  it("それ以外は現在のシーズン（開始前は「開始前」）", () => {
    expect(
      listSeasonOf({
        status: "in_progress",
        season: "1901 年春",
        final_season: null,
      }),
    ).toEqual({ term: "シーズン", value: "1901 年春" });
    expect(
      listSeasonOf({
        status: "preparing",
        season: null,
        final_season: null,
      }),
    ).toEqual({ term: "シーズン", value: "開始前" });
  });
});
