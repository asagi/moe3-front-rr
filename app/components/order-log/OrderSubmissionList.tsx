import { PowerImage } from "~/components/power-image/PowerImage";
import { type GameRegulation, POWER_LABELS, seasonLabel } from "~/lib/game";
import {
  type OrderSubmission,
  isSubmissionSucceeded,
  submissionErrorLabel,
  submissionPhaseLabel,
  submissionUserLabel,
} from "~/lib/order-log";
import { orderNotation } from "~/lib/orders";
import styles from "./OrderSubmissionList.module.css";

export interface OrderSubmissionListProps {
  faceType: GameRegulation["face_type"];
  /** 確定の履歴（新しい順） */
  submissions: OrderSubmission[];
}

/** 命令の確定の履歴（確定ログ）。1 回の確定ごとに、時刻・国・結果・送られた命令を出す */
export const OrderSubmissionList = ({
  faceType,
  submissions,
}: OrderSubmissionListProps) => {
  if (submissions.length === 0) {
    return <p className={styles.empty}>確定の記録はありません</p>;
  }
  return (
    <ol className={styles.list}>
      {submissions.map((s) => (
        <li key={s.id} className={styles.item}>
          <SubmissionItem faceType={faceType} submission={s} />
        </li>
      ))}
    </ol>
  );
};

const SubmissionItem = ({
  faceType,
  submission: s,
}: {
  faceType: GameRegulation["face_type"];
  submission: OrderSubmission;
}) => {
  const succeeded = isSubmissionSucceeded(s);
  return (
    <article className={styles.card} aria-label={`${s.created_at} の確定`}>
      <div className={styles.head}>
        <time className={styles.time} dateTime={s.created_at.replace(" ", "T")}>
          {s.created_at}
        </time>
        <span className={styles.result} data-success={succeeded}>
          {succeeded ? "成功" : `失敗（${submissionErrorLabel(s)}）`}
        </span>
      </div>
      <div className={styles.who}>
        {s.power && <PowerImage faceType={faceType} code={s.power} size={24} />}
        <span className={styles.power}>
          {s.power ? POWER_LABELS[s.power] : "担当国なし"}
        </span>
        <span className={styles.username}>{submissionUserLabel(s.user)}</span>
        <span className={styles.phase}>
          {seasonLabel(s.season)} {submissionPhaseLabel(s)}
        </span>
      </div>
      {s.actor && (
        <p className={styles.actor}>
          管理者{" "}
          <span className={styles.username}>{submissionUserLabel(s.actor)}</span>{" "}
          が視点変更で操作
        </p>
      )}
      <OrderLines submission={s} />
    </article>
  );
};

const OrderLines = ({ submission: s }: { submission: OrderSubmission }) => {
  if (s.orders == null) {
    return <p className={styles.note}>命令を読み取れませんでした</p>;
  }
  if (s.orders.length === 0) {
    return <p className={styles.note}>命令なし（すべて初期値に戻す）</p>;
  }
  return (
    <ul className={styles.orders}>
      {s.orders.map((o, i) => (
        <li key={`${o.location}-${i}`} className={styles.order}>
          {orderNotation(o)}
          {/* 他国のユニットへの命令は仮定命令（解決には使われない） */}
          {s.power && o.unit_power !== s.power && (
            <span className={styles.hypothetical}>
              （仮定：{POWER_LABELS[o.unit_power]}）
            </span>
          )}
        </li>
      ))}
    </ul>
  );
};
