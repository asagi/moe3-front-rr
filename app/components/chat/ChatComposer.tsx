import { type ReactNode, useEffect, useId, useState } from "react";
import { AdminImage, PowerImage } from "~/components/power-image/PowerImage";
import { UserAvatar } from "~/components/user-avatar/UserAvatar";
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
   * （オープンは白、密談は青系、独り言は暗いグレー）。オープンでは全員に公開される旨の注意も出す
   */
  channelKind?: "open" | "group" | "personal";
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
}: ChatComposerProps) => {
  const id = useId();
  const [text, setText] = useState("");
  useEffect(() => setText(""), [resetKey]);
  const hasDraft = text.trim() !== "";
  useEffect(() => onDraftChange?.(hasDraft), [hasDraft]);

  const disabled = disabledReason != null;
  const tooLong = text.length > MAX_MESSAGE_LENGTH;
  const canSend = !disabled && !submitting && !tooLong && text.trim() !== "";
  const send = () => {
    if (canSend) onSend?.(text);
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
    >
      {notice && <div className={styles.composerNotice}>{notice}</div>}
      {(error || tooLong) && (
        <p className={styles.composerError} role="alert">
          {tooLong
            ? `${MAX_MESSAGE_LENGTH} 文字までです（${text.length} 文字）`
            : error}
        </p>
      )}
      {/* 密談や独り言のつもりでの誤爆を防ぐ（管理人発言は全員向けと分かっているので出さない） */}
      {channelKind === "open" && !disabled && sender.kind !== "admin" && (
        <p className={styles.composerWarning}>
          この発言はただちに全員に公開されます。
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
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // 改行は Enter、送信は Ctrl / ⌘ + Enter
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              send();
            }
          }}
          // 書きかけがあるときは、コピーできるよう読み取り専用にとどめる
          disabled={disabled && !hasDraft}
          readOnly={disabled}
          placeholder={disabledReason ?? "発言を入力"}
        />
        <button
          type="submit"
          className={styles.sendButton}
          disabled={!canSend}
          aria-label="送信"
          title="送信（Ctrl + Enter）"
        >
          <SendIcon />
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
