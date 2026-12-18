import { useEffect, useId, useRef, useState } from "react";
import {
  GAME_COMMENT_MAX_LENGTH,
  commentError,
  commentLength,
} from "~/lib/game";
import styles from "./GameInfo.module.css";

export interface GameCommentProps {
  /** 今のコメント。未記入は null */
  comment: string | null;
  /** 書き換えられるか（卓主と管理者モード中の管理者） */
  editable?: boolean;
  /** 保存中か（ボタンを無効にする） */
  submitting?: boolean;
  /** 保存に失敗したときのエラーメッセージ */
  error?: string | null;
  /** 「保存する」押下時の処理（前後の空白は落とす前の入力値） */
  onSave?: (comment: string) => void;
}

/**
 * 卓主の募集情報のコメント。卓主には「編集」を出し、その場で書き換えられる。
 * 卓主以外には、コメントがなければ何も出さない
 */
export const GameComment = ({
  comment,
  editable = false,
  submitting = false,
  error,
  onSave,
}: GameCommentProps) => {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment ?? "");
  // 前に開いたときのエラーは出さない（この編集で保存したあとだけ出す）
  const [showError, setShowError] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 保存が終わって、エラーがなければ編集を閉じる
  const wasSubmitting = useRef(submitting);
  useEffect(() => {
    if (wasSubmitting.current && !submitting) {
      if (error) setShowError(true);
      else setEditing(false);
    }
    wasSubmitting.current = submitting;
  }, [submitting, error]);

  // 編集を始めたら入力欄にフォーカスする
  useEffect(() => {
    if (editing) textareaRef.current?.focus();
  }, [editing]);

  if (!editable && !comment) return null;

  const invalid = commentError(draft);
  const length = commentLength(draft.trim());
  const unchanged = (draft.trim() || null) === (comment ?? null);

  return (
    <section className={styles.section} aria-labelledby={`${id}-title`}>
      <div className={styles.commentHeader}>
        <h3 id={`${id}-title`} className={styles.sectionTitle}>
          コメント
        </h3>
        {editable && !editing && (
          <button
            type="button"
            className={styles.textButton}
            onClick={() => {
              setDraft(comment ?? "");
              setShowError(false);
              setEditing(true);
            }}
          >
            {comment ? "編集" : "書く"}
          </button>
        )}
      </div>

      {editing ? (
        <form
          className={styles.commentForm}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!invalid && !unchanged) onSave?.(draft);
          }}
        >
          {showError && error && (
            <p className={styles.formError} role="alert">
              {error}
            </p>
          )}
          <label className="sr-only" htmlFor={`${id}-input`}>
            コメント
          </label>
          <textarea
            ref={textareaRef}
            id={`${id}-input`}
            name="comment"
            className={`${styles.control} ${styles.commentInput}`}
            aria-invalid={!!invalid}
            aria-describedby={`${id}-counter`}
            rows={5}
            placeholder="初心者歓迎、のんびり進めたい、など"
            disabled={submitting}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <p
            id={`${id}-counter`}
            className={`${styles.counter} ${invalid ? styles.counterOver : ""}`}
          >
            {invalid ?? `${length} / ${GAME_COMMENT_MAX_LENGTH}`}
          </p>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.secondaryButton}
              disabled={submitting}
              onClick={() => setEditing(false)}
            >
              やめる
            </button>
            <button
              type="submit"
              className={styles.primaryButton}
              disabled={submitting || !!invalid || unchanged}
            >
              {submitting ? "保存中…" : "保存する"}
            </button>
          </div>
        </form>
      ) : comment ? (
        <p className={styles.comment}>{comment}</p>
      ) : (
        <p className={styles.empty}>コメントはまだありません。</p>
      )}
    </section>
  );
};
