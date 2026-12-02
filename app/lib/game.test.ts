import { describe, expect, it } from "vitest";
import { ownerPhaseOf } from "~/lib/game";

describe("ownerPhaseOf", () => {
  it("募集中と開始待ちは開戦前夜として変えられる", () => {
    expect(ownerPhaseOf({ status: "preparing", phase_kind: "ready" })).toBe("ready");
    expect(ownerPhaseOf({ status: "ready", phase_kind: "ready" })).toBe("ready");
  });

  it("メインフェイズと感想戦は変えられる", () => {
    expect(ownerPhaseOf({ status: "in_progress", phase_kind: "main" })).toBe("main");
    expect(ownerPhaseOf({ status: "finished", phase_kind: "debrief" })).toBe("debrief");
  });

  it("撤退・調整フェイズと、閉じた・中止の卓は変えられない", () => {
    expect(ownerPhaseOf({ status: "in_progress", phase_kind: "retreat" })).toBeNull();
    expect(ownerPhaseOf({ status: "in_progress", phase_kind: "adjustment" })).toBeNull();
    expect(ownerPhaseOf({ status: "closed", phase_kind: "debrief" })).toBeNull();
    expect(ownerPhaseOf({ status: "aborted", phase_kind: "ready" })).toBeNull();
  });
});
