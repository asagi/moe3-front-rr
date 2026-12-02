import { describe, expect, it } from "vitest";
import { countUnread, mergeReadState, readPositionOf } from "~/lib/read-state";

describe("countUnread", () => {
  const candidates = { open: ["01", "02", "03"], efg: ["02", "04"] };

  it("チャンネルの既読の位置より新しい発言を数える。覚えていないチャンネルは since から", () => {
    expect(countUnread({ since: "01", channels: { open: "02" } }, candidates)).toEqual({
      open: 1,
      efg: 2,
    });
  });

  it("since が空文字なら、すべて未読", () => {
    expect(countUnread({ since: "", channels: {} }, candidates)).toEqual({ open: 3, efg: 2 });
  });

  it("since が未記録・既読の位置がなければ数えない", () => {
    expect(countUnread({ since: null, channels: {} }, candidates)).toEqual({});
    expect(countUnread(null, candidates)).toEqual({});
  });

  it("未読がないチャンネルは含めない", () => {
    expect(countUnread({ since: "04", channels: {} }, candidates)).toEqual({});
  });
});

describe("mergeReadState", () => {
  it("チャンネルごとに新しいほうを取る（戻らない）", () => {
    expect(
      mergeReadState(
        { since: "01", channels: { open: "05", efg: "02" } },
        { since: "01", channels: { open: "03", efg: "04", f: "01" } },
      ),
    ).toEqual({ since: "01", channels: { open: "05", efg: "04", f: "01" } });
  });

  it("since は先に分かっているほうを使う", () => {
    expect(mergeReadState({ since: null, channels: {} }, { since: "02", channels: {} }).since).toBe("02");
    expect(mergeReadState(undefined, { since: "02", channels: {} }).since).toBe("02");
  });
});

describe("readPositionOf", () => {
  it("チャンネルの既読の位置。覚えていないチャンネルは since", () => {
    const state = { since: "01", channels: { open: "03" } };
    expect(readPositionOf("g-pos-1", "asagi", "open", state)).toBe("03");
    expect(readPositionOf("g-pos-1", "asagi", "efg", state)).toBe("01");
  });

  it("since が未記録・既読の位置がなければ null", () => {
    expect(readPositionOf("g-pos-2", "asagi", "open", { since: null, channels: {} })).toBeNull();
    expect(readPositionOf("g-pos-3", "asagi", "open", null)).toBeNull();
  });
});
