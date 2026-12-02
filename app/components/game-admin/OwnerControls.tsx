import { useEffect, useState } from "react";
import { type GameRegulation, formatDateTimeJa } from "~/lib/game";
import {
  durationLabel,
  earliestNextUpdate,
  isFiveMinuteStep,
  isShortened,
  minutesBetween,
  shiftDays,
} from "~/lib/next-update";
import styles from "./GameAdmin.module.css";

/** 各操作の送信状態 */
export interface ControlState {
  submitting: boolean;
  /** 失敗したときの文言 */
  error: string | null;
}

/* ---- 次回更新時刻 ---- */

/** 変更の試算（PUT next-update-at の dry_run）の結果 */
export interface NextUpdatePreview {
  /** 変更後の次回更新時刻 */
  nextUpdateAt: string;
  /** その次のメインフェイズの期限（撤退・調整がない場合）。感想戦は null（卓が閉じる） */
  followingUpdateAt: string | null;
}

export interface NextUpdateFormProps extends ControlState {
  /** 今の次回更新時刻（JST、"YYYY-MM-DD HH:mm"）。未設定なら null */
  current: string | null;
  /** 今のフェイズ（開戦前夜・メインフェイズ・感想戦） */
  phase: "ready" | "main" | "debrief";
  regulation: Pick<GameRegulation, "progress_mode" | "duration_type">;
  /** 今の時刻（ミリ秒）。省略すると画面を開いてからの時計を使う（Storybook で固定するため） */
  now?: number;
  /** 試算しているか */
  previewing: boolean;
  /** 試算の結果。ボタンで試算した値の結果が届いたら、確認の枠を出す */
  preview: NextUpdatePreview | null;
  /** ボタンを押した：この値で試算する */
  onPreview: (value: string) => void;
  /** 確認の枠で確定した：この値で変える */
  onSubmit: (value: string) => void;
}

/** "YYYY-MM-DD HH:mm" ⇔ <input type="datetime-local"> の値 */
const toInputValue = (value: string) => value.replace(" ", "T");
const fromInputValue = (value: string) => value.replace("T", " ");

/** 画面を開いてからの時計（30 秒ごと）。サーバーで描くときは null */
const useNow = (fixed: number | undefined) => {
  const [now, setNow] = useState<number | null>(fixed ?? null);
  useEffect(() => {
    if (fixed != null) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30 * 1000);
    return () => window.clearInterval(timer);
  }, [fixed]);
  return fixed ?? now;
};

/**
 * 次回更新時刻の変更。延長も前倒しもできる。分は 5 分刻みで、今から 30 分より後だけ。
 * 押すとサーバーで試算し、変更後の日時と、その次のメインフェイズの日時を確認してから変える。
 * 感想戦では「卓を閉じる時刻」として出す
 */
export const NextUpdateForm = ({
  current,
  phase,
  regulation,
  now: fixedNow,
  submitting,
  previewing,
  error,
  preview,
  onPreview,
  onSubmit,
}: NextUpdateFormProps) => {
  const [value, setValue] = useState(current ? toInputValue(current) : "");
  // 試算を頼んだ値（確認の枠を出す値）。戻る・確定で消す
  const [pending, setPending] = useState<string | null>(null);
  const now = useNow(fixedNow);
  const earliest = now == null ? null : earliestNextUpdate(now);
  const next = fromInputValue(value);
  const debrief = phase === "debrief";
  // 通常・定時進行は、開始時刻を保ったまま日付だけを動かす早押しを出す
  const dayButtons =
    !debrief && regulation.duration_type === "normal" && regulation.progress_mode === "scheduled";
  // 今の期限より前に、選べる時刻がない（短期のメインフェイズなど）
  const cannotAdvance = current != null && earliest != null && earliest >= current;

  const problem =
    value === ""
      ? "日時を入力してください"
      : !isFiveMinuteStep(next)
        ? "分は 5 分刻みで指定してください"
        : earliest != null && next < earliest
          ? "今から 30 分より後を指定してください"
          : null;
  const unchanged = current != null && next === current;
  const direction = current != null && next < current ? "前倒し" : "延長";
  const busy = submitting || previewing;
  const shown = pending != null && preview?.nextUpdateAt === pending ? preview : null;

  const shift = (days: number) => {
    if (value === "") return;
    setValue(toInputValue(shiftDays(next, days)));
  };
  const canShiftEarlier =
    value !== "" && (earliest == null || shiftDays(next, -1) >= earliest);

  const title = debrief ? "卓を閉じる時刻" : "次回更新時刻";
  return (
    <section className={styles.section} aria-labelledby="next-update-title">
      <h3 id="next-update-title" className={styles.title}>
        {title}
      </h3>
      <p className={styles.current}>
        今の設定：{current ? formatDateTimeJa(current) : "未設定"}
      </p>
      <form
        className={styles.row}
        onSubmit={(e) => {
          e.preventDefault();
          if (problem || unchanged || busy) return;
          setPending(next);
          onPreview(next);
        }}
      >
        <label className="sr-only" htmlFor="next-update-input">
          {debrief ? "新しい卓を閉じる時刻" : "新しい次回更新時刻"}
        </label>
        <input
          id="next-update-input"
          type="datetime-local"
          className={styles.input}
          value={value}
          min={earliest ? toInputValue(earliest) : undefined}
          step={300}
          onChange={(e) => {
            setValue(e.target.value);
            setPending(null);
          }}
        />
        <button
          type="submit"
          className={styles.primary}
          disabled={busy || !!problem || unchanged}
        >
          {previewing ? "確認中…" : submitting ? "変更中…" : `${direction}する`}
        </button>
      </form>
      {dayButtons && (
        <div className={styles.buttons}>
          <button
            type="button"
            className={styles.secondary}
            disabled={busy || !canShiftEarlier}
            onClick={() => shift(-1)}
          >
            1 日早める
          </button>
          <button
            type="button"
            className={styles.secondary}
            disabled={busy || value === ""}
            onClick={() => shift(1)}
          >
            1 日延ばす
          </button>
        </div>
      )}
      {value !== "" && problem && <p className={styles.hint}>{problem}</p>}
      {cannotAdvance && (
        <p className={styles.hint}>
          この卓は今、前倒しできません（今から 30 分より後にしか変更できないため）。
        </p>
      )}
      {shown && (
        <NextUpdateConfirm
          preview={shown}
          direction={direction}
          phase={phase}
          regulation={regulation}
          onConfirm={() => {
            onSubmit(shown.nextUpdateAt);
            setPending(null);
          }}
          onCancel={() => setPending(null)}
        />
      )}
      <p className={styles.note}>
        {debrief
          ? "この時刻に卓が閉じます。延長も前倒しもできます。今から 30 分より後を指定してください。変更するとシステムメッセージで全員に知らされます。"
          : "延長も前倒しもできます。今から 30 分より後を指定してください。変更するとシステムメッセージで全員に知らされます。"}
      </p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </section>
  );
};

/** 確定前の確認（変更後の日時と、その次のメインフェイズの日時） */
const NextUpdateConfirm = ({
  preview,
  direction,
  phase,
  regulation,
  onConfirm,
  onCancel,
}: {
  preview: NextUpdatePreview;
  direction: "延長" | "前倒し";
  phase: NextUpdateFormProps["phase"];
  regulation: NextUpdateFormProps["regulation"];
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  const { nextUpdateAt, followingUpdateAt } = preview;
  const following =
    phase === "debrief" || followingUpdateAt == null ? null : followingUpdateAt;
  const length = following ? minutesBetween(nextUpdateAt, following) : null;
  const shortened = following != null && isShortened(nextUpdateAt, following, regulation);
  return (
    <div className={styles.confirm} role="alertdialog" aria-label="確認">
      <p>
        {phase === "debrief"
          ? `卓を閉じる時刻を ${formatDateTimeJa(nextUpdateAt)} に${direction}します。この時刻に卓が閉じます。`
          : `次回更新日時を ${formatDateTimeJa(nextUpdateAt)} に${direction}します。`}
      </p>
      {following && length != null && (
        <p className={shortened ? styles.warning : undefined}>
          {phase === "ready" ? "1901 年春のメインフェイズ" : "その次のメインフェイズ"}
          の更新日時は {formatDateTimeJa(following)} になります（撤退・調整がない場合。メインフェイズは{" "}
          {durationLabel(length)}
          {shortened ? "で、ふだんより短くなります" : ""}）。
        </p>
      )}
      <div className={styles.buttons}>
        <button type="button" className={styles.primary} onClick={onConfirm}>
          {direction}する
        </button>
        <button type="button" className={styles.secondary} onClick={onCancel}>
          戻る
        </button>
      </div>
    </div>
  );
};

/* ---- 和平終了（講和） ---- */

export interface DrawProposalControlProps extends ControlState {
  /** 講和を宣言しているか */
  current: boolean;
  onChange: (value: boolean) => void;
}

/**
 * 和平終了（講和）の宣言・撤回。宣言すると、次の更新で講和が成立して終戦する（それまでは撤回できる）
 */
export const DrawProposalControl = ({ current, submitting, error, onChange }: DrawProposalControlProps) => {
  const [confirming, setConfirming] = useState<boolean | null>(null);

  return (
    <section className={styles.section} aria-labelledby="draw-title">
      <h3 id="draw-title" className={styles.title}>
        和平終了
      </h3>
      <p className={styles.current}>
        {current
          ? "講和を宣言しています。次の更新で講和が成立して終戦します。"
          : "講和は宣言していません。宣言すると、次の更新で講和が成立して終戦します。"}
      </p>
      {confirming == null ? (
        <div className={styles.buttons}>
          {!current && (
            <button type="button" className={styles.danger} disabled={submitting} onClick={() => setConfirming(true)}>
              講和を宣言する
            </button>
          )}
          {current && (
            <button type="button" className={styles.secondary} disabled={submitting} onClick={() => setConfirming(false)}>
              講和を撤回する
            </button>
          )}
        </div>
      ) : (
        <div className={styles.confirm} role="alertdialog" aria-label="確認">
          <p>
            {confirming
              ? "講和を宣言します。次の更新で終戦になります。よろしいですか？"
              : "講和を撤回します。よろしいですか？"}
          </p>
          <div className={styles.buttons}>
            <button
              type="button"
              className={confirming ? styles.danger : styles.primary}
              onClick={() => {
                onChange(confirming);
                setConfirming(null);
              }}
            >
              {confirming ? "宣言する" : "撤回する"}
            </button>
            <button type="button" className={styles.secondary} onClick={() => setConfirming(null)}>
              戻る
            </button>
          </div>
        </div>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </section>
  );
};

/* ---- 進行モード ---- */

export interface ProgressModeControlProps extends ControlState {
  current: "scheduled" | "consensus";
  onSwitch: () => void;
}

/** 定時進行から合意進行への切り替え（元には戻せない） */
export const ProgressModeControl = ({ current, submitting, error, onSwitch }: ProgressModeControlProps) => {
  const [confirming, setConfirming] = useState(false);

  return (
    <section className={styles.section} aria-labelledby="progress-mode-title">
      <h3 id="progress-mode-title" className={styles.title}>
        進行モード
      </h3>
      <p className={styles.current}>今の設定：{current === "consensus" ? "合意進行" : "定時進行"}</p>
      {current === "scheduled" &&
        (confirming ? (
          <div className={styles.confirm} role="alertdialog" aria-label="確認">
            <p>合意進行に切り替えます。定時進行には戻せません。よろしいですか？</p>
            <div className={styles.buttons}>
              <button
                type="button"
                className={styles.primary}
                onClick={() => {
                  onSwitch();
                  setConfirming(false);
                }}
              >
                切り替える
              </button>
              <button type="button" className={styles.secondary} onClick={() => setConfirming(false)}>
                戻る
              </button>
            </div>
          </div>
        ) : (
          <div className={styles.buttons}>
            <button type="button" className={styles.primary} disabled={submitting} onClick={() => setConfirming(true)}>
              {submitting ? "切り替え中…" : "合意進行に切り替える"}
            </button>
          </div>
        ))}
      <p className={styles.note}>
        合意進行では、操作が必要な国の全員が即時進行に合意すると、次回更新時刻を待たずに進みます。
      </p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </section>
  );
};
