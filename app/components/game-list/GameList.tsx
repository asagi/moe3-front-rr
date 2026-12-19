import { useEffect, useState } from "react";
import { Link, useNavigation } from "react-router";
import {
  DURATION_TYPE_LABELS,
  FACE_TYPE_LABELS,
  GAME_STATUS_LABELS,
  type GameStatus,
  type GameSummary,
  MAX_PLAYERS,
  PROGRESS_MODE_LABELS,
  displayName,
  gameTitle,
  isEnded,
  isRecruiting,
  listSeasonOf,
  listStatusOf,
} from "~/lib/game";
import styles from "./GameList.module.css";

export interface GameListProps {
  /** 表示する卓。null なら取得に失敗したものとしてエラーを出す */
  games: GameSummary[] | null;
  /** 0 件のときに表示するメッセージ */
  emptyMessage: string;
}

/** 卓の一覧（各行は卓のページへのリンク。卓の状態に合わせたページが開く） */
export const GameList = ({ games, emptyMessage }: GameListProps) => {
  // 押した卓は、移り先のページが出るまで枠を色付きにする（押せたことがすぐ分かるように）。
  // 入口のルートは別のページへリダイレクトするので、NavLink の isPending では途中で消える。
  // そのため押した卓を覚えておき、移り終わったら（idle に戻ったら）忘れる
  const navigation = useNavigation();
  const [pendingUuid, setPendingUuid] = useState<string | null>(null);
  useEffect(() => {
    if (navigation.state === "idle") setPendingUuid(null);
  }, [navigation.state]);

  if (games == null) {
    return (
      <p className={styles.message} role="alert">
        卓の一覧を取得できませんでした。時間をおいて再度お試しください。
      </p>
    );
  }
  if (games.length === 0) {
    return <p className={styles.message}>{emptyMessage}</p>;
  }

  return (
    <ul className={styles.list}>
      {games.map((game) => {
        const season = listSeasonOf(game);
        return (
          <li key={game.game_uuid}>
            {/* 卓の状態に合わせたページ（卓情報・チャット・命令）に、入口のルートから移る */}
            <Link
              to={`/games/${game.game_uuid}/enter`}
              className={
                pendingUuid === game.game_uuid
                  ? `${styles.item} ${styles.pending}`
                  : styles.item
              }
              onClick={() => setPendingUuid(game.game_uuid)}
            >
              <div className={styles.head}>
                <span className={styles.title}>
                  <GameTitle game={game} />
                  {game.is_private && <LockIcon />}
                </span>
                <StatusBadge status={listStatusOf(game)} />
              </div>
              <dl className={styles.meta}>
                <div>
                  <dt>{season.term}</dt>
                  <dd>{season.value}</dd>
                </div>
                {/* 終わった卓（クローズ・中止）には次回更新がない */}
                {!isEnded(game) && (
                  <div>
                    <dt>次回更新</dt>
                    <dd>{game.next_update_at ?? "未定"}</dd>
                  </div>
                )}
                {/* 参加者数は募集中だけ出す（開戦前夜以降は 7 人そろっているので自明） */}
                {isRecruiting(game) && (
                  <div>
                    <dt>参加</dt>
                    <dd>
                      {game.player_count} / {MAX_PLAYERS} 人
                    </dd>
                  </div>
                )}
              </dl>
              <ul className={styles.tags} aria-label="レギュレーション">
                <li>{FACE_TYPE_LABELS[game.regulation.face_type]}</li>
                <li>{DURATION_TYPE_LABELS[game.regulation.duration_type]}</li>
                <li>{PROGRESS_MODE_LABELS[game.regulation.progress_mode]}</li>
              </ul>
            </Link>
          </li>
        );
      })}
    </ul>
  );
};

/**
 * 卓の見出し。卓番号のない卓（募集中の卓や、採番前に中止した卓）は、
 * 卓主の名前で見分けられるようにする（卓主が見つからない卓は今までどおり「番号未定」）
 */
const GameTitle = ({ game }: { game: GameSummary }) => {
  if (game.game_number != null || game.owner == null) {
    return <span className={styles.titleText}>{gameTitle(game)}</span>;
  }
  return (
    <span className={styles.titleText}>
      卓主：{displayName(game.owner)}
      <span className={styles.ownerId}>（@{game.owner.username}）</span>
    </span>
  );
};

const StatusBadge = ({ status }: { status: GameStatus }) => (
  <span className={styles.status} data-status={status}>
    {GAME_STATUS_LABELS[status] ?? status}
  </span>
);

/** 鍵卓の印（卓の名前の右に出す） */
const LockIcon = () => (
  <svg
    className={styles.lock}
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="鍵卓"
    fill="currentColor"
  >
    <title>鍵卓</title>
    <path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3H9zm3 3.5a1.75 1.75 0 0 1 1 3.19V19h-2v-2.31a1.75 1.75 0 0 1 1-3.19z" />
  </svg>
);
