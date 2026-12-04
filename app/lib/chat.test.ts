import { describe, expect, it } from "vitest";
import { type ChatMessage, boardPanelOf, firstUnreadOf } from "~/lib/chat";

const msg = (id: string, o: Partial<ChatMessage> = {}): ChatMessage => ({
  message_uuid: id,
  sender: "f",
  sender_kind: "power",
  sender_user: null,
  turn: "1901s",
  context: "…",
  kind: "public",
  recipients: null,
  created_at: "2026-12-02 09:00",
  ...o,
});

describe("firstUnreadOf", () => {
  const self = { power: "g" as const, username: "asagi" };

  it("そのチャンネルの、既読の位置より新しい最初の発言", () => {
    const messages = [msg("01"), msg("02"), msg("03")];
    expect(firstUnreadOf(messages, self, "open", "01")).toBe("02");
    expect(firstUnreadOf(messages, self, "open", "03")).toBeNull();
  });

  it("システムメッセージと自分の発言は未読にしない", () => {
    const messages = [
      msg("02", { sender_kind: "system", kind: "system", sender: null }),
      msg("03", { sender: "g" }),
      msg("04"),
    ];
    expect(firstUnreadOf(messages, self, "open", "01")).toBe("04");
  });

  it("管理人の視点でオープンチャンネルに混ぜて見える密談・独り言は使わない", () => {
    const admin = { power: null, username: "admin" };
    const messages = [
      msg("01"),
      msg("02", { kind: "confidential", sender: "e", recipients: ["f"] }),
      msg("03", { kind: "personal", sender: "f" }),
    ];
    // 既読の位置（オープンチャンネルの発言）は 01 まで。02・03 は別のチャンネルなので未読にしない
    expect(firstUnreadOf(messages, admin, "open", "01")).toBeNull();
    expect(firstUnreadOf([...messages, msg("04")], admin, "open", "01")).toBe(
      "04",
    );
  });
});

describe("boardPanelOf", () => {
  const seasons = ["ready", "1901s", "1901f", "1902s"];

  it("今のメインフェイズを見ているときだけ、今の盤面も使う（覚えておかない）", () => {
    expect(boardPanelOf(seasons, "1902s", "main")).toEqual({
      season: "1901f",
      label: "1901 年秋の結果",
      current: "1902s",
      cacheable: false,
    });
  });

  it("撤退・調整フェイズや過去のシーズンでは、直前のシーズンの盤面だけ", () => {
    expect(boardPanelOf(seasons, "1902s", "retreat")).toMatchObject({
      current: null,
      cacheable: true,
    });
    expect(boardPanelOf(seasons, "1901f", "main")).toMatchObject({
      season: "1901s",
      current: null,
      cacheable: true,
    });
  });

  it("1901 年春のメインフェイズは、初期配置に今の盤面を重ねる", () => {
    expect(boardPanelOf(["ready", "1901s"], "1901s", "main")).toEqual({
      season: "ready",
      label: "初期配置",
      current: "1901s",
      cacheable: false,
    });
  });
});
