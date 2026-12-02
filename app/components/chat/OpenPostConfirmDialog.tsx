import { useEffect, useId, useRef } from "react";
import { PowerImage } from "~/components/power-image/PowerImage";
import { type GameRegulation, type PowerCode, POWER_LABELS } from "~/lib/game";
import styles from "./OpenPostConfirmDialog.module.css";

export interface OpenPostConfirmDialogProps {
  /** 確かめる発言の本文。null なら閉じる */
  message: string | null;
  faceType: GameRegulation["face_type"];
  /** 発言する担当国 */
  power: PowerCode;
  /** 滅亡した国か（オープンチャンネルへの発言は Ghost 発言になる。アイコンは白黒） */
  defeated?: boolean;
  /** 「発言する」を押した */
  onConfirm?: () => void;
  /** 「キャンセル」・Esc・枠の外のクリックで閉じた（入力欄の文章は残す） */
  onCancel?: () => void;
}

/**
 * プレイ中のオープンチャンネルに担当国として発言する前の確認ダイアログ。
 * 全員に公開されることを確かめ、密談のつもりの誤爆を防ぐ
 */
export const OpenPostConfirmDialog = ({
  message,
  faceType,
  power,
  defeated = false,
  onConfirm,
  onCancel,
}: OpenPostConfirmDialogProps) => {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = message != null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-note`}
      // Esc で閉じたときもキャンセルにする
      onCancel={(e) => {
        e.preventDefault();
        onCancel?.();
      }}
      // 枠の外（背景）をクリックしたらキャンセル
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel?.();
      }}
    >
      <h4 id={`${id}-title`} className={styles.title}>
        オープンチャンネルに発言します
      </h4>
      <div className={styles.sender}>
        <PowerImage faceType={faceType} code={power} size={40} defeated={defeated} />
        <span>{POWER_LABELS[power]}</span>
      </div>
      {message != null && <p className={styles.message}>{message}</p>}
      <p id={`${id}-note`} className={styles.note}>
        全員に公開されますが、よろしいですか？
      </p>
      {/* 開いたときはキャンセルにフォーカスが当たる（先頭のボタン）。Enter でそのまま送らないように */}
      <div className={styles.actions}>
        <button type="button" className={styles.secondaryButton} onClick={() => onCancel?.()}>
          キャンセル
        </button>
        <button type="button" className={styles.primaryButton} onClick={() => onConfirm?.()}>
          発言する
        </button>
      </div>
    </dialog>
  );
};
