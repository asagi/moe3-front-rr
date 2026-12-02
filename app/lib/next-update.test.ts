import { describe, expect, it } from "vitest";
import {
  durationLabel,
  earliestNextUpdate,
  isShortened,
  jstToMs,
  minutesBetween,
  msToJst,
  shiftDays,
} from "~/lib/next-update";

describe("jstToMs / msToJst", () => {
  it("JST の文字列とミリ秒を行き来できる", () => {
    expect(msToJst(jstToMs("2026-12-02 21:05"))).toBe("2026-12-02 21:05");
    // JST の 0:00 は UTC の前日 15:00
    expect(new Date(jstToMs("2026-12-03 00:00")).toISOString()).toBe("2026-12-02T15:00:00.000Z");
  });
});

describe("earliestNextUpdate", () => {
  it("現在時刻 + 30 分より後の、5 分刻みの時刻", () => {
    expect(earliestNextUpdate(jstToMs("2026-12-02 12:00") + 20 * 1000)).toBe("2026-12-02 12:35");
    expect(earliestNextUpdate(jstToMs("2026-12-02 12:03"))).toBe("2026-12-02 12:35");
  });

  it("ちょうど 30 分後は選べない（30 分以内はエラー）", () => {
    expect(earliestNextUpdate(jstToMs("2026-12-02 12:00"))).toBe("2026-12-02 12:35");
  });

  it("日付をまたぐ", () => {
    expect(earliestNextUpdate(jstToMs("2026-12-02 23:50"))).toBe("2026-12-03 00:25");
  });
});

describe("shiftDays", () => {
  it("時刻を保ったまま日付をずらす（月をまたぐ）", () => {
    expect(shiftDays("2026-11-30 21:00", 1)).toBe("2026-12-01 21:00");
    expect(shiftDays("2026-12-01 00:00", -1)).toBe("2026-11-30 00:00");
  });
});

describe("durationLabel / minutesBetween", () => {
  it("長さを時間と分で出す", () => {
    expect(durationLabel(minutesBetween("2026-12-02 21:00", "2026-12-03 00:00"))).toBe("3 時間");
    expect(durationLabel(30)).toBe("30 分");
    expect(durationLabel(150)).toBe("2 時間 30 分");
  });
});

describe("isShortened", () => {
  const normal = { duration_type: "normal" } as const;
  it("通常の卓で、次のメインフェイズが 12 時間未満なら短い", () => {
    expect(isShortened("2026-12-02 21:00", "2026-12-03 00:00", normal)).toBe(true);
    expect(isShortened("2026-12-02 00:00", "2026-12-03 00:00", normal)).toBe(false);
  });

  it("短期の卓は 30 分がふだんの長さ", () => {
    expect(isShortened("2026-12-02 21:00", "2026-12-02 21:30", { duration_type: "short" })).toBe(false);
  });
});
