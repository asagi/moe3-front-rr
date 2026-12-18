import { PowerImage } from "~/components/power-image/PowerImage";
import { UserAvatar } from "~/components/user-avatar/UserAvatar";
import {
  type GamePlayer,
  type GameRegulation,
  POWER_LABELS,
  displayName,
} from "~/lib/game";
import styles from "./GameInfo.module.css";

export interface GameOwnerCardProps {
  owner: GamePlayer;
  faceType: GameRegulation["face_type"];
}

/** 卓主のアカウントと希望国（開始後は担当国） */
export const GameOwnerCard = ({ owner, faceType }: GameOwnerCardProps) => {
  const name = displayName(owner.user);
  // 開始後は担当国、開始前は希望国を出す
  const power = owner.power ?? owner.requested_power;
  // 開始前の希望国は、狭い画面で名前を押しつぶさないよう「希望」を国名の上に小さく出す
  const requested = owner.power == null && owner.requested_power != null;
  const powerLabel = owner.power
    ? POWER_LABELS[owner.power]
    : owner.requested_power
      ? POWER_LABELS[owner.requested_power]
      : "希望なし";

  return (
    <section className={styles.section} aria-labelledby="game-owner-title">
      <h3 id="game-owner-title" className={styles.sectionTitle}>
        卓主
      </h3>
      {/* 参加者の行と同じく、左に人・右に国の横 1 行（卓主だと分かるよう、左端に色の線を引く） */}
      <div className={styles.ownerCard}>
        <UserAvatar name={name} avatarUrl={owner.user.avatar_url} size={48} />
        <div className={styles.ownerName}>
          <span className={styles.userName}>{name}</span>
          <span className={styles.userId}>@{owner.user.username}</span>
        </div>
        <div className={styles.ownerPower}>
          {/* 参加者の行と同じく、画像を右端に揃えるため国名を先に出す */}
          <span className={styles.ownerPowerLabel}>
            {requested && (
              <span className={styles.ownerPowerCaption}>
                希望<span className="sr-only">：</span>
              </span>
            )}
            <span>{powerLabel}</span>
          </span>
          <PowerImage faceType={faceType} code={power} size={48} />
        </div>
      </div>
    </section>
  );
};
