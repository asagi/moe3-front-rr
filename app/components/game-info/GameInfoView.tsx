import { type GameDetail, MAX_PLAYERS, isRecruiting } from "~/lib/game";
import { GameComment } from "./GameComment";
import styles from "./GameInfo.module.css";
import {
  GameJoinForm,
  GameJoinLoginPrompt,
  type GameJoinValues,
} from "./GameJoinForm";
import { GameOwnerCard } from "./GameOwnerCard";
import { GamePlayerList } from "./GamePlayerList";
import { GameRegulationTable } from "./GameRegulationTable";

export interface GameInfoViewProps {
  game: GameDetail;
  /** ログインしているか（参加登録フォームかログインの案内かを決める） */
  loggedIn: boolean;
  /** コメントを書き換えられるか（卓主と管理者モード中の管理者）。省略時は卓主かどうか */
  commentEditable?: boolean;
  /** 参加申請の送信中か */
  joinSubmitting?: boolean;
  /** 参加申請の失敗の文言 */
  joinError?: string | null;
  /** 参加登録フォームの「申請する」 */
  onJoin?: (values: GameJoinValues) => void;
  /** ログインの案内の「ログイン」 */
  onLogin?: () => void;
  /** コメントの保存中か */
  commentSubmitting?: boolean;
  /** コメントの保存の失敗の文言 */
  commentError?: string | null;
  /** 卓主のコメントの「保存する」 */
  onSaveComment?: (comment: string) => void;
}

/** 卓情報ページ（/games/:uuid）の中身。ローダー・action はルート側が持ち、ここは描くだけ */
export const GameInfoView = ({
  game,
  loggedIn,
  commentEditable = game.is_owner,
  joinSubmitting = false,
  joinError,
  onJoin,
  onLogin,
  commentSubmitting = false,
  commentError,
  onSaveComment,
}: GameInfoViewProps) => {
  const owner = game.players.find((p) => p.is_owner);
  const others = game.players.filter((p) => !p.is_owner);
  const recruiting = isRecruiting(game);
  // 卓主の希望は必ず通るので、その国は選択肢に出さない
  const excludePowers = owner?.requested_power ? [owner.requested_power] : [];

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-5">
      {owner && (
        <GameOwnerCard owner={owner} faceType={game.regulation.face_type} />
      )}

      <GameComment
        comment={game.comment}
        editable={commentEditable}
        submitting={commentSubmitting}
        error={commentError}
        onSave={onSaveComment}
      />

      <GameRegulationTable
        regulation={game.regulation}
        startAt={game.start_at}
        isPrivate={game.is_private}
      />

      <GamePlayerList
        players={others}
        faceType={game.regulation.face_type}
        remaining={
          recruiting ? Math.max(MAX_PLAYERS - game.players.length, 0) : null
        }
      />

      {recruiting &&
        !game.is_owner &&
        (game.is_joined ? (
          <p className={styles.success}>この卓には参加申請済みです。</p>
        ) : !loggedIn ? (
          <GameJoinLoginPrompt onLogin={() => onLogin?.()} />
        ) : (
          <GameJoinForm
            faceType={game.regulation.face_type}
            excludePowers={excludePowers}
            isPrivate={game.is_private}
            submitting={joinSubmitting}
            error={joinError}
            onSubmit={(values) => onJoin?.(values)}
          />
        ))}
    </div>
  );
};
