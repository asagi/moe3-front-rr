// チャットの書きかけの発言を、ブラウザのタブの中（sessionStorage）に持つための関数。
// タブバーなどで画面を移っても、戻ってきたら入力欄に書きかけを戻す。
// - 卓 × 見ている人 × 発言者の種類 × チャンネルごとに分ける
//   （密談の書きかけがオープンに出たり、別の人・管理人として出たりしないように）
// - タブを閉じれば消える。送信に成功したとき・空にしたときも消す

const PREFIX = "moe3:chat-draft:";

/** 書きかけを覚えておくキー */
export const chatDraftKey = (parts: {
  gameUuid: string;
  viewer: string;
  senderKind: string;
  channelId: string;
}) =>
  `${PREFIX}${parts.gameUuid}:${parts.viewer}:${parts.senderKind}:${parts.channelId}`;

/** ブラウザの sessionStorage（サーバーや、使えない設定のときは null） */
const sessionStore = (): Storage | null => {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
};

/** 覚えている書きかけ（なければ ""） */
export const loadChatDraft = (key: string, storage = sessionStore()) => {
  try {
    return storage?.getItem(key) ?? "";
  } catch {
    return "";
  }
};

/** 書きかけを覚える。空白だけなら消す */
export const saveChatDraft = (key: string, text: string, storage = sessionStore()) => {
  try {
    if (text.trim() === "") storage?.removeItem(key);
    else storage?.setItem(key, text);
  } catch {
    // 容量オーバーなどで覚えられなくても、入力はそのまま続けられるようにする
  }
};

/** 書きかけを消す（送信に成功したとき） */
export const clearChatDraft = (key: string, storage = sessionStore()) =>
  saveChatDraft(key, "", storage);
