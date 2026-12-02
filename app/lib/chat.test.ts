import { describe, expect, it } from "vitest";
import { type ChatMessage, firstUnreadOf } from "~/lib/chat";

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
    expect(firstUnreadOf([...messages, msg("04")], admin, "open", "01")).toBe("04");
  });
});
