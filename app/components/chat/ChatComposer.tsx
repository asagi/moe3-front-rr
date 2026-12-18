import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { AdminImage, PowerImage } from "~/components/power-image/PowerImage";
import { UserAvatar } from "~/components/user-avatar/UserAvatar";
import { clearChatDraft, loadChatDraft, saveChatDraft } from "~/lib/chat-draft";
import { type GameRegulation, type PowerCode, POWER_LABELS } from "~/lib/game";
import styles from "./Chat.module.css";

/** 本文の最大文字数（API の上限） */
export const MAX_MESSAGE_LENGTH = 2000;

/** 誰として発言するか（入力欄の左のアイコン） */
export type ChatComposerSender =
  /** 開戦前夜・感想戦など担当国で発言しないとき（Discord のアバター） */
  | { kind: "user"; name: string; avatarUrl: string | null }
  /** 担当国として発言するとき（defeated なら滅亡した国の Ghost 発言で、白黒の画像） */
  | {
      kind: "power";
      faceType: GameRegulation["face_type"];
      power: PowerCode;
      defeated?: boolean;
    }
  /** 管理者モード中の管理人発言 */
  | { kind: "admin"; faceType: GameRegulation["face_type"] };

export interface ChatComposerProps {
  sender: ChatComposerSender;
  /** 書き込めない理由。指定すると入力欄と送信ボタンを無効にして、入力欄にこの文言を出す */
  disabledReason?: string;
  /** 送信中か */
  submitting?: boolean;
  /** 送信に失敗したときの文言 */
  error?: string | null;
  /** 変わったら入力欄を空にする（送信に成功したときに増やす） */
  resetKey?: number;
  /** 送信ボタン（または Ctrl / ⌘ + Enter）で呼ばれる */
  onSend?: (context: string) => void;
  /** 書きかけの発言があるかが変わったら呼ばれる */
  onDraftChange?: (hasDraft: boolean) => void;
  /** 入力欄の上に出すお知らせ（新しいシーズンが始まったときなど） */
  notice?: ReactNode;
  /**
   * どのチャンネルの入力欄か。入力欄の色をそのチャンネルの発言の色に寄せる
   * （オープンは白、密談は青系、独り言は暗いグレー）。
   * 誤爆の防止は、送信前の確認ダイアログ（チャンネル画面）で行う
   */
  channelKind?: "open" | "group" | "personal";
  /**
   * 書きかけを覚えておくキー（chatDraftKey で作る）。指定すると、画面を移って戻ってきても
   * 書きかけが入力欄に戻る（送信に成功したら消す）
   */
  draftKey?: string;
}

/** 発言の送信フォーム（画面下に固定して使う入力欄） */
export const ChatComposer = ({
  sender,
  disabledReason,
  submitting = false,
  error,
  resetKey = 0,
  onSend,
  onDraftChange,
  notice,
  channelKind = "open",
  draftKey,
}: ChatComposerProps) => {
  const id = useId();
  const [text, setText] = useState("");
  // 覚えている書きかけを戻す。サーバーの描画と食い違わないよう、表示してから戻す。
  // 書き込めないとき（過去のシーズンを見ているときなど）は戻さない（覚えたままにしておく）
  useEffect(() => {
    if (draftKey && disabledReason == null) setText(loadChatDraft(draftKey));
  }, [draftKey]);
  const changeText = (next: string) => {
    setText(next);
    if (draftKey) saveChatDraft(draftKey, next);
  };
  // 送信に成功したら空にする（表示したときの resetKey では空にしない。戻した書きかけを消さないため）
  const resetKeyRef = useRef(resetKey);
  useEffect(() => {
    if (resetKeyRef.current === resetKey) return;
    resetKeyRef.current = resetKey;
    setText("");
    if (draftKey) clearChatDraft(draftKey);
  }, [resetKey]);
  // 送り始めたら、覚えている書きかけを消す（送信中に画面を移ると成功を受け取れず、
  // 戻ったときに送った文章が書きかけとして出てしまうため）。失敗したら覚え直す。
  // 確認ダイアログを開いただけでは消さない（キャンセルして画面を移っても残るように）
  useEffect(() => {
    if (!draftKey) return;
    if (submitting) clearChatDraft(draftKey);
    else if (error) saveChatDraft(draftKey, text);
  }, [submitting]);
  // 前後の空白・改行は送らない（吹き出しの下に空行が出るのを防ぐ）
  const trimmed = text.trim();
  const hasDraft = trimmed !== "";
  useEffect(() => onDraftChange?.(hasDraft), [hasDraft]);

  const disabled = disabledReason != null;
  const tooLong = trimmed.length > MAX_MESSAGE_LENGTH;
  const canSend = !disabled && !submitting && !tooLong && hasDraft;
  const send = () => {
    if (canSend) onSend?.(trimmed);
  };

  return (
    <form
      className={styles.composer}
      data-channel={channelKind}
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      aria-label="発言する"
      aria-busy={submitting}
    >
      {notice && <div className={styles.composerNotice}>{notice}</div>}
      {(error || tooLong) && (
        <p className={styles.composerError} role="alert">
          {tooLong
            ? `${MAX_MESSAGE_LENGTH} 文字までです（${trimmed.length} 文字）`
            : error}
        </p>
      )}
      <div className={styles.composerRow}>
        <SenderIcon sender={sender} />
        <label htmlFor={id} className="sr-only">
          {`${senderLabel(sender)}として発言`}
        </label>
        <textarea
          id={id}
          name="context"
          rows={1}
          value={text}
          onChange={(e) => changeText(e.target.value)}
          onKeyDown={(e) => {
            // 改行は Enter、送信は Ctrl / ⌘ + Enter
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              send();
            }
          }}
          // 書きかけがあるときは、コピーできるよう読み取り専用にとどめる
          disabled={disabled && !hasDraft}
          // 送信中は、送った文章が反映されて空になるまで、グレーにして書き足せなくする
          readOnly={disabled || submitting}
          placeholder={disabledReason ?? "発言を入力"}
        />
        <button
          type="submit"
          className={styles.sendButton}
          disabled={!canSend}
          aria-label="送信"
          title={submitting ? "送信中" : "送信（Ctrl + Enter）"}
        >
          {submitting ? <span className={styles.sendSpinner} /> : <SendIcon />}
        </button>
      </div>
    </form>
  );
};

const senderLabel = (sender: ChatComposerSender) => {
  switch (sender.kind) {
    case "user":
      return sender.name;
    case "power":
      return POWER_LABELS[sender.power];
    case "admin":
      return "管理人";
  }
};

const SenderIcon = ({ sender }: { sender: ChatComposerSender }) => {
  const title = senderLabel(sender);
  switch (sender.kind) {
    case "user":
      return (
        <span title={title}>
          <UserAvatar
            name={sender.name}
            avatarUrl={sender.avatarUrl}
            size={40}
          />
        </span>
      );
    case "power":
      return (
        <span title={title}>
          <PowerImage
            faceType={sender.faceType}
            code={sender.power}
            size={40}
            defeated={sender.defeated}
          />
        </span>
      );
    case "admin":
      return (
        <span title={title}>
          <AdminImage faceType={sender.faceType} size={40} />
        </span>
      );
  }
};

const SendIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path d="M2.5 21 23 12 2.5 3 2.5 10l14 2-14 2z" />
  </svg>
);
