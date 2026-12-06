import { type ReactNode, useEffect, useState } from "react";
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
  /** 今のフェイズ（メインフェイズ・感想戦。開戦前夜は StartForm で開始日時を変える） */
  phase: "main" | "debrief";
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
          current={current}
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
          : dayButtons
            ? "延長も前倒しもできます。今から 30 分より後を指定してください。時刻を変えると、毎日のメインフェイズ終了時刻もその時刻に変わります。変更するとシステムメッセージで全員に知らされます。"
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

/** "YYYY-MM-DD HH:mm" の時刻部分（"HH:mm"） */
const timeOf = (value: string) => value.slice(-5);

/** 確定前の確認（変更後の日時と、その次のメインフェイズの日時） */
const NextUpdateConfirm = ({
  preview,
  direction,
  phase,
  regulation,
  current,
  onConfirm,
  onCancel,
}: {
  preview: NextUpdatePreview;
  direction: "延長" | "前倒し";
  phase: NextUpdateFormProps["phase"];
  regulation: NextUpdateFormProps["regulation"];
  current: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  const { nextUpdateAt, followingUpdateAt } = preview;
  const following =
    phase === "debrief" || followingUpdateAt == null ? null : followingUpdateAt;
  // 通常・定時進行は、時刻（時:分）がその次以降に引き継がれる。
  // サーバーの試算（その次の期限が同じ時刻になっているか）で判断し、時刻が変わるときだけ添える
  const newTime = timeOf(nextUpdateAt);
  const dailyChanged =
    following != null &&
    regulation.duration_type === "normal" &&
    regulation.progress_mode === "scheduled" &&
    timeOf(following) === newTime &&
    current != null &&
    timeOf(current) !== newTime;
  return (
    <ConfirmBox confirmLabel={`${direction}する`} onConfirm={onConfirm} onCancel={onCancel}>
      <p>
        {phase === "debrief"
          ? `卓を閉じる時刻を ${formatDateTimeJa(nextUpdateAt)} に${direction}します。この時刻に卓が閉じます。`
          : `次回更新日時を ${formatDateTimeJa(nextUpdateAt)} に${direction}します。`}
      </p>
      {dailyChanged && <p>毎日のメインフェイズ終了時刻も {newTime} になります。</p>}
      {following && (
        <FollowingLine
          label="その次のメインフェイズ"
          from={nextUpdateAt}
          following={following}
          regulation={regulation}
          // あいだに撤退・調整が起きると、期限がずれることがある
          assumption="撤退・調整がない場合。"
        />
      )}
    </ConfirmBox>
  );
};

/** 確定前の確認の枠（中身と、確定・戻るのボタン） */
const ConfirmBox = ({
  confirmLabel,
  onConfirm,
  onCancel,
  children,
}: {
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  children: ReactNode;
}) => (
  <div className={styles.confirm} role="alertdialog" aria-label="確認">
    {children}
    <div className={styles.buttons}>
      <button type="button" className={styles.primary} onClick={onConfirm}>
        {confirmLabel}
      </button>
      <button type="button" className={styles.secondary} onClick={onCancel}>
        戻る
      </button>
    </div>
  </div>
);

/** 1 つ目のメインフェイズ（または次のメインフェイズ）の期限と長さの行。短くなるなら目立たせる */
const FollowingLine = ({
  label,
  from,
  following,
  regulation,
  assumption = "",
}: {
  label: string;
  from: string;
  following: string;
  regulation: Pick<GameRegulation, "duration_type">;
  /** 計算の前提（括弧の中の頭に添える） */
  assumption?: string;
}) => {
  const length = minutesBetween(from, following);
  const shortened = isShortened(from, following, regulation);
  return (
    <p className={shortened ? styles.warning : undefined}>
      {label}の更新日時は {formatDateTimeJa(following)} になります（{assumption}メインフェイズは{" "}
      {durationLabel(length)}
      {shortened ? "で、ふだんより短くなります" : ""}）。
    </p>
  );
};

/* ---- 開始日時（開戦前夜） ---- */

/** 開始日時の変更の試算（PUT start の dry_run）の結果 */
export interface StartPreview {
  /** 変更後の開始日時 */
  startAt: string;
  /** 1901 年春のメインフェイズの期限 */
  followingUpdateAt: string | null;
}

/** 0〜23 時 */
const HOURS = Array.from({ length: 24 }, (_, h) => h);

export interface StartFormProps extends ControlState {
  /** 今の開始日時（JST、"YYYY-MM-DD HH:mm"。分は 00） */
  current: string;
  /** 募集中か（7 人そろわなければ、開始日時に卓が中止になる） */
  recruiting: boolean;
  regulation: Pick<GameRegulation, "progress_mode" | "duration_type">;
  /** 今の時刻（ミリ秒）。省略すると画面を開いてからの時計を使う（Storybook で固定するため） */
  now?: number;
  /** 試算しているか */
  previewing: boolean;
  /** 試算の結果。ボタンで試算した値の結果が届いたら、確認の枠を出す */
  preview: StartPreview | null;
  /** ボタンを押した：この開始日と更新時刻で試算する */
  onPreview: (startDate: string, firstPeriodHour: number) => void;
  /** 確認の枠で確定した：この開始日と更新時刻に変える */
  onSubmit: (startDate: string, firstPeriodHour: number) => void;
}

/**
 * 開戦前夜（募集中・開始待ち）の開始日時の変更。卓を作るときと同じく、開始日と更新時刻（時）で指定する。
 * 更新時刻を変えると、毎日のメインフェイズ終了時刻も変わる（開始日時と毎日のメインフェイズ終了時刻がずれないように、まとめて変える）。
 * 押すとサーバーで試算し、変更後の開始日時と 1901 年春のメインフェイズの期限を確認してから変える
 */
export const StartForm = ({
  current,
  recruiting,
  regulation,
  now: fixedNow,
  submitting,
  previewing,
  error,
  preview,
  onPreview,
  onSubmit,
}: StartFormProps) => {
  const [currentDate, currentTime] = current.split(" ");
  const currentHour = Number(currentTime.slice(0, 2));
  const [date, setDate] = useState(currentDate);
  const [hour, setHour] = useState(currentHour);
  // 試算を頼んだ開始日時（確認の枠を出す値）。戻る・確定で消す
  const [pending, setPending] = useState<string | null>(null);
  const now = useNow(fixedNow);
  const earliest = now == null ? null : earliestNextUpdate(now);
  const startAt = date === "" ? "" : `${date} ${String(hour).padStart(2, "0")}:00`;
  const problem =
    date === ""
      ? "開始日を入力してください"
      : earliest != null && startAt < earliest
        ? "開始日時は、今から 30 分より後を指定してください"
        : null;
  const unchanged = startAt === current;
  const direction = startAt < current ? "前倒し" : "延長";
  const busy = submitting || previewing;
  const shown = pending != null && preview?.startAt === pending ? preview : null;
  // 更新時刻が毎日のメインフェイズ終了時刻として使われるのは、通常・定時進行の卓だけ
  const daily =
    regulation.duration_type === "normal" && regulation.progress_mode === "scheduled";
  const reset = () => setPending(null);

  return (
    <section className={styles.section} aria-labelledby="start-title">
      <h3 id="start-title" className={styles.title}>
        開始日時
      </h3>
      <p className={styles.current}>今の設定：{formatDateTimeJa(current)}</p>
      <form
        className={styles.row}
        onSubmit={(e) => {
          e.preventDefault();
          if (problem || unchanged || busy) return;
          setPending(startAt);
          onPreview(date, hour);
        }}
      >
        <label className="sr-only" htmlFor="start-date-input">
          新しい開始日
        </label>
        <input
          id="start-date-input"
          type="date"
          className={styles.input}
          value={date}
          min={earliest ? earliest.slice(0, 10) : undefined}
          onChange={(e) => {
            setDate(e.target.value);
            reset();
          }}
        />
        <span className={styles.row}>
          <select
            className={styles.input}
            aria-label="新しい更新時刻（時）"
            value={String(hour)}
            onChange={(e) => {
              setHour(Number(e.target.value));
              reset();
            }}
          >
            {HOURS.map((h) => (
              <option key={h} value={String(h)}>
                {h}
              </option>
            ))}
          </select>
          <span aria-hidden="true">時</span>
        </span>
        <button
          type="submit"
          className={styles.primary}
          disabled={busy || !!problem || unchanged}
        >
          {previewing ? "確認中…" : submitting ? "変更中…" : `${direction}する`}
        </button>
      </form>
      {problem && date !== "" && <p className={styles.hint}>{problem}</p>}
      {shown && (
        <ConfirmBox
          confirmLabel={`${direction}する`}
          onConfirm={() => {
            onSubmit(date, hour);
            reset();
          }}
          onCancel={reset}
        >
          <p>開始日時を {formatDateTimeJa(shown.startAt)} に{direction}します。</p>
          {daily && hour !== currentHour && <p>毎日のメインフェイズ終了時刻は {hour} 時になります。</p>}
          {shown.followingUpdateAt && (
            <FollowingLine
              label="1901 年春のメインフェイズ"
              from={shown.startAt}
              following={shown.followingUpdateAt}
              regulation={regulation}
            />
          )}
        </ConfirmBox>
      )}
      {recruiting && (
        <p className={styles.note}>この時刻までに 7 人そろわなければ、卓は中止になります。</p>
      )}
      <p className={styles.note}>
        {daily
          ? "更新時刻は、毎日のメインフェイズ終了時刻にもなります（変えると両方が変わります）。"
          : "更新時刻は、開始の時刻にだけ使われます。"}
        延長も前倒しもできます。今から 30 分より後を指定してください。変更するとシステムメッセージで全員に知らされます。
      </p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </section>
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
