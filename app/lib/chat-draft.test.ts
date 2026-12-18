import { describe, expect, it } from "vitest";
import { chatDraftKey, clearChatDraft, loadChatDraft, saveChatDraft } from "~/lib/chat-draft";

/** sessionStorage の代わり */
const memoryStorage = (): Storage => {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => void map.delete(k),
    setItem: (k, v) => void map.set(k, v),
  };
};

const key = chatDraftKey({ gameUuid: "g", viewer: "alice", senderKind: "power", channelId: "open" });

describe("chat-draft", () => {
  it("覚えた書きかけを読める。チャンネルが違えば別", () => {
    const storage = memoryStorage();
    saveChatDraft(key, "こんにちは\n", storage);
    expect(loadChatDraft(key, storage)).toBe("こんにちは\n");
    const other = chatDraftKey({ gameUuid: "g", viewer: "alice", senderKind: "power", channelId: "efg" });
    expect(loadChatDraft(other, storage)).toBe("");
  });

  it("空白だけ・送信後は消す", () => {
    const storage = memoryStorage();
    saveChatDraft(key, "abc", storage);
    saveChatDraft(key, "  \n", storage);
    expect(storage.length).toBe(0);
    saveChatDraft(key, "abc", storage);
    clearChatDraft(key, storage);
    expect(loadChatDraft(key, storage)).toBe("");
  });

  it("ストレージが使えなくても例外を出さない", () => {
    const broken = {
      ...memoryStorage(),
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("quota");
      },
    } as Storage;
    expect(loadChatDraft(key, broken)).toBe("");
    expect(() => saveChatDraft(key, "abc", broken)).not.toThrow();
    expect(loadChatDraft(key, null)).toBe("");
  });
});
