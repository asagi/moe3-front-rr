import { describe, expect, it } from "vitest";
import { listSeasonLabel, listStatusOf, ownerPhaseOf } from "~/lib/game";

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

describe("listSeasonLabel", () => {
  it("感想戦中は「感想戦」", () => {
    expect(
      listSeasonLabel({
        status: "solo",
        season: null,
        final_season: "1905 年秋",
      }),
    ).toBe("感想戦");
    expect(
      listSeasonLabel({ status: "draw", season: null, final_season: null }),
    ).toBe("感想戦");
  });

  it("クローズした卓は最終シーズン", () => {
    expect(
      listSeasonLabel({
        status: "closed",
        season: null,
        final_season: "1905 年秋",
      }),
    ).toBe("最終シーズン 1905 年秋");
    expect(
      listSeasonLabel({ status: "closed", season: null, final_season: null }),
    ).toBe("—");
  });

  it("それ以外は現在のシーズン（開始前は「開始前」）", () => {
    expect(
      listSeasonLabel({
        status: "in_progress",
        season: "1901 年春",
        final_season: null,
      }),
    ).toBe("1901 年春");
    expect(
      listSeasonLabel({
        status: "preparing",
        season: null,
        final_season: null,
      }),
    ).toBe("開始前");
  });
});
