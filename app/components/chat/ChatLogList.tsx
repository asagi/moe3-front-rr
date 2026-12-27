import { Fragment } from "react";
import { AdminImage, PowerImage } from "~/components/power-image/PowerImage";
import { UserAvatar } from "~/components/user-avatar/UserAvatar";
import {
  type ChatMessage,
  isGhost,
  logCategoryOf,
  recipientsOf,
  senderName,
} from "~/lib/chat";
import {
  type GameRegulation,
  POWER_LABELS,
  type PowerCode,
  formatMonthDayJa,
} from "~/lib/game";
import {
  firstMessageOf,
  groupChatItems,
  itemKey,
  lastMessageOf,
} from "~/lib/system-notice";
import styles from "./ChatLog.module.css";
import { ProvinceText } from "./ProvinceText";
import { BoardEditGroup, SystemNoticeItem } from "./SystemNotice";

export interface ChatLogListProps {
  /** 古い順のメッセージ（視点・フィルタで絞ったあと） */
  messages: ChatMessage[];
  faceType: GameRegulation["face_type"];
  /** 何も出すものがないときの文言 */
  emptyText?: string;
  /** 視点の国。その国の発言は、チャンネル画面の自分の発言と同じく右に寄せる。指定なしなら null */
  pov?: PowerCode | null;
}

/**
 * 第三者用ログビューアーの発言一覧。
 * チャンネルに分けず、すべての発言を時系列に 1 列で並べる
 */
export const ChatLogList = ({
  messages,
  faceType,
  emptyText = "このシーズンの発言はまだありません",
  pov = null,
}: ChatLogListProps) => {
  if (messages.length === 0) {
    return <p className={styles.empty}>{emptyText}</p>;
  }
  // 盤面編集の通知が続いたら 1 行にまとめる
  const items = groupChatItems(messages);
  return (
    <ol className={styles.log} aria-label="メッセージ">
      {items.map((item, i) => {
        const m = firstMessageOf(item);
        const prev = i > 0 ? lastMessageOf(items[i - 1]) : null;
        const date = m.created_at.slice(0, 10);
        const newDay = prev == null || prev.created_at.slice(0, 10) !== date;
        return (
          <Fragment key={itemKey(item)}>
            {newDay && (
              <li className={styles.date} aria-hidden="true">
                {formatMonthDayJa(date)}
              </li>
            )}
            {item.kind === "boardEdits" ? (
              <BoardEditGroup
                messages={item.messages}
                faceType={faceType}
                variant="log"
              />
            ) : (
              <LogItem
                message={m}
                faceType={faceType}
                pov={pov}
                // 同じ人が同じ宛先に続けて発言したら、2 つ目からはアイコンと名前を省く
                continued={
                  !newDay && prev != null && groupKey(prev) === groupKey(m)
                }
              />
            )}
          </Fragment>
        );
      })}
    </ol>
  );
};

/** 発言者と宛先が同じ発言をまとめるためのキー */
const groupKey = (m: ChatMessage) =>
  [
    m.sender_kind,
    m.sender ?? "",
    m.sender_user?.username ?? "",
    logCategoryOf(m),
    recipientsOf(m).join(""),
  ].join(":");

/** 密談の宛先（「オーストリア、フランス」） */
const recipientsLabel = (m: ChatMessage) =>
  recipientsOf(m)
    .map((c) => POWER_LABELS[c])
    .join("、");

/** 発言者名の行（密談は宛先も出す） */
const headLabel = (m: ChatMessage, name: string) =>
  logCategoryOf(m) === "private" ? `${name} to: ${recipientsLabel(m)}` : name;

const LogItem = ({
  message: m,
  faceType,
  pov,
  continued,
}: {
  message: ChatMessage;
  faceType: GameRegulation["face_type"];
  pov: PowerCode | null;
  continued: boolean;
}) => {
  const time = (
    <time className={styles.time} dateTime={m.created_at}>
      {m.created_at.slice(11)}
    </time>
  );
  const name = senderName(m);
  if (m.sender_kind === "system" || name == null) {
    return <SystemNoticeItem message={m} faceType={faceType} variant="log" />;
  }

  const category = logCategoryOf(m);
  const mine = pov != null && m.sender_kind === "power" && m.sender === pov;
  const bubbleClass = [
    styles.bubble,
    category === "private" ? styles.private : "",
    category === "personal" ? styles.personal : "",
    category === "open" && mine ? styles.mine : "",
    isGhost(m) ? styles.ghost : "",
  ].join(" ");
  const bubble = (srLabel: string) =>
    m.kind === "masked" ? (
      <p className={bubbleClass}>
        {srLabel && <span className="sr-only">{srLabel}</span>}
        <span aria-hidden="true">……</span>
        <span className="sr-only">（内容は非公開）</span>
      </p>
    ) : (
      <p className={bubbleClass}>
        {srLabel && <span className="sr-only">{srLabel}</span>}
        <ProvinceText text={m.context ?? ""} />
      </p>
    );

  if (mine) {
    // 視点の国の発言は、チャンネル画面の自分の発言と同じくアイコンと名前を出さずに右へ寄せる（時刻は左下）。
    // 密談は吹き出しの上に宛先を、独り言は「独り言」と出す
    const head =
      category === "private"
        ? `to: ${recipientsLabel(m)}`
        : category === "personal"
          ? "独り言"
          : null;
    return (
      <li
        className={`${styles.item} ${styles.mineItem} ${continued ? styles.continued : ""}`}
      >
        {time}
        <div className={styles.mineBody}>
          {head && !continued && (
            <span className={styles.head} aria-hidden="true">
              {head}
            </span>
          )}
          {bubble(
            category === "personal"
              ? `${name}（独り言）: `
              : head
                ? `${name} ${head}: `
                : `${name}: `,
          )}
        </div>
      </li>
    );
  }

  const label = headLabel(m, name);
  return (
    <li className={`${styles.item} ${continued ? styles.continued : ""}`}>
      <span className={styles.icon}>
        {!continued && (
          <SenderIcon message={m} faceType={faceType} name={name} />
        )}
      </span>
      <div className={styles.body}>
        {continued ? (
          <span className="sr-only">{label}</span>
        ) : (
          <span className={styles.head}>
            {label}
            {category === "personal" && (
              <span className="sr-only">（独り言）</span>
            )}
          </span>
        )}
        <div className={styles.bubbleRow}>
          {bubble("")}
          {time}
        </div>
      </div>
    </li>
  );
};

const SenderIcon = ({
  message,
  faceType,
  name,
}: {
  message: ChatMessage;
  faceType: GameRegulation["face_type"];
  name: string;
}) => {
  switch (message.sender_kind) {
    case "admin":
      return <AdminImage faceType={faceType} size={40} />;
    case "user":
      return (
        <UserAvatar
          name={name}
          avatarUrl={message.sender_user?.avatar_url}
          size={40}
        />
      );
    default:
      // Ghost 発言（滅亡した国）は白黒の画像
      return (
        <PowerImage
          faceType={faceType}
          code={message.sender}
          size={40}
          defeated={isGhost(message)}
        />
      );
  }
};
