import { describe, expect, it } from "vitest";
import {
  commentError,
  commentLength,
  isIndexableGame,
  lastPlayedSeason,
  listSeasonOf,
  listStatusOf,
  normalizeComment,
  ownerPhaseOf,
} from "~/lib/game";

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

describe("募集情報のコメント", () => {
  it("前後の空白・改行を落とし、空なら null にする", () => {
    expect(normalizeComment("  よろしく\nお願いします \n")).toBe(
      "よろしく\nお願いします",
    );
    expect(normalizeComment(" \n ")).toBeNull();
  });

  it("絵文字も 1 文字と数える", () => {
    expect(commentLength("😀あ")).toBe(2);
  });

  it("前後の空白を落として 500 文字までなら通す", () => {
    expect(commentError(`${"あ".repeat(500)}\n\n`)).toBeUndefined();
    expect(commentError("あ".repeat(501))).toBe(
      "コメントは 500 文字以内で入力してください",
    );
  });
});

describe("isIndexableGame", () => {
  it("感想戦中とクローズ済みの卓は検索結果に載せる", () => {
    for (const status of ["finished", "solo", "draw", "closed"] as const) {
      expect(isIndexableGame({ status })).toBe(true);
    }
  });

  it("開始前・進行中・中止の卓は載せない", () => {
    for (const status of [
      "preparing",
      "ready",
      "in_progress",
      "aborted",
    ] as const) {
      expect(isIndexableGame({ status })).toBe(false);
    }
  });
});

describe("lastPlayedSeason", () => {
  it("感想戦を除いた最後のシーズンを返す", () => {
    expect(
      lastPlayedSeason({ seasons: ["ready", "1901s", "1901f", "debrief"] }),
    ).toBe("1901f");
  });

  it("始まっていない卓は null", () => {
    expect(lastPlayedSeason({ seasons: ["ready"] })).toBeNull();
  });
});
