/** 卓のステータス（感想戦は solo / draw。finished は今の API では返らない） */
export type GameStatus =
  | "preparing"
  | "ready"
  | "in_progress"
  | "finished"
  | "solo"
  | "draw"
  | "closed"
  | "aborted";

export interface GameRegulation {
  face_type: "girls" | "flags";
  progress_mode: "scheduled" | "consensus";
  duration_type: "short" | "normal";
}

/** GET /games の一覧に含まれる卓 */
export interface GameSummary {
  game_uuid: string;
  /** 卓番号（採番前は null） */
  game_number: number | null;
  status: GameStatus;
  /** 現在のシーズン（例: "1901 年春"）。開始前は null */
  season: string | null;
  /** 次回更新日時（JST、"YYYY-MM-DD HH:mm"） */
  next_update_at: string | null;
  regulation: GameRegulation;
  player_count: number;
  /** リクエスト者がその卓の卓主か（未認証時は false） */
  is_owner: boolean;
  /** 鍵卓か */
  is_private: boolean;
  /** 卓主のプロフィール（数値 ID とアバターは返らない）。卓主が見つからない場合は null */
  owner: Pick<GamePlayerUser, "username" | "global_name"> | null;
  /**
   * 勝敗（感想戦中・クローズ済みの卓）。それ以外は null。
   * クローズすると status は closed になるので、勝敗はこちらで見る
   */
  result: "solo" | "draw" | null;
  /** 最後に遊んだシーズン（感想戦の直前。例: "1905 年秋"）。感想戦中・クローズ済みの卓だけ。それ以外は null */
  final_season: string | null;
}

/**
 * 卓一覧に出すステータス。クローズした卓も、感想戦中と同じく勝敗（単独勝利・引き分け）を出す
 */
export const listStatusOf = (
  game: Pick<GameSummary, "status" | "result">,
): GameStatus =>
  game.status === "closed" && game.result != null ? game.result : game.status;

/**
 * 卓一覧の「シーズン」欄（見出しと中身）。
 * 感想戦中は「シーズン：感想戦」、クローズした卓は「最終シーズン：1905 年秋」（最後に遊んだシーズン）
 */
export const listSeasonOf = (
  game: Pick<GameSummary, "status" | "season" | "final_season">,
): { term: string; value: string } => {
  switch (game.status) {
    case "solo":
    case "draw":
    case "finished":
      return { term: "シーズン", value: "感想戦" };
    case "closed":
      return { term: "最終シーズン", value: game.final_season ?? "—" };
    default:
      return { term: "シーズン", value: game.season ?? "開始前" };
  }
};

/** 1 卓あたりの最大人数 */
export const MAX_PLAYERS = 7;

export const GAME_STATUS_LABELS: Record<GameStatus, string> = {
  preparing: "募集中",
  ready: "開始待ち",
  in_progress: "進行中",
  finished: "終了",
  solo: "単独勝利",
  draw: "引き分け",
  closed: "クローズ",
  aborted: "中止",
};

export const FACE_TYPE_LABELS: Record<GameRegulation["face_type"], string> = {
  girls: "娘",
  flags: "旗",
};

export const PROGRESS_MODE_LABELS: Record<
  GameRegulation["progress_mode"],
  string
> = {
  scheduled: "定時進行",
  consensus: "合意進行",
};

/** 期間タイプの呼び名（卓一覧のタグなど） */
export const DURATION_TYPE_LABELS: Record<
  GameRegulation["duration_type"],
  string
> = {
  short: "短期",
  normal: "標準",
};

/** 期間タイプごとのメインフェイズの長さ（募集画面の選択肢など） */
export const MAIN_PHASE_LENGTH_LABELS: Record<
  GameRegulation["duration_type"],
  string
> = {
  short: "30 分",
  normal: "24 時間",
};

/** 期間タイプごとの撤退・調整フェイズの長さ（募集画面の補足） */
export const SUB_PHASE_LENGTH_LABELS: Record<
  GameRegulation["duration_type"],
  string
> = {
  short: "10 分",
  normal: "30 分",
};

/** メインフェイズの長さの下に添える、撤退・調整フェイズの長さ（例: "撤退・調整は 30 分ずつ"） */
export const formatSubPhaseLengths = (
  durationType: GameRegulation["duration_type"],
) => `撤退・調整は ${SUB_PHASE_LENGTH_LABELS[durationType]}ずつ`;

/** 卓の表示名（採番前は「番号未定」） */
export const gameTitle = (game: Pick<GameSummary, "game_number">) =>
  game.game_number == null ? "番号未定" : `第 ${game.game_number} 卓`;

/** 国（1 文字コードは API の requested_power と画像ファイル名に使う） */
export const POWERS = [
  { code: "a", label: "オーストリア" },
  { code: "e", label: "イギリス" },
  { code: "f", label: "フランス" },
  { code: "g", label: "ドイツ" },
  { code: "i", label: "イタリア" },
  { code: "r", label: "ロシア" },
  { code: "t", label: "トルコ" },
] as const;

export type PowerCode = (typeof POWERS)[number]["code"];

export const POWER_LABELS = Object.fromEntries(
  POWERS.map((p) => [p.code, p.label]),
) as Record<PowerCode, string>;

/**
 * 国の画像 URL。"x" は管理人の画像（国未定・希望なしの画像ではない）
 * @param size 60 または 100（px）
 * @param defeated 滅亡した国の白黒の画像（dfpl）にするか。管理人の画像にはない
 */
export const powerImageUrl = (
  faceType: GameRegulation["face_type"],
  code: PowerCode | "x",
  size: 60 | 100 = 60,
  defeated = false,
) =>
  `/images/power/${faceType === "girls" ? "girl" : "flag"}/${defeated && code !== "x" ? "dfpl" : "pl"}${code}${size}.png`;

/** 卓に参加しているユーザー（Discord のプロフィール） */
export interface GamePlayerUser {
  discord_user_id: string;
  username: string;
  global_name: string | null;
  avatar_url: string | null;
}

/** 卓の参加者 */
export interface GamePlayer {
  user: GamePlayerUser;
  /** 卓主か */
  is_owner: boolean;
  /** 希望国（希望なしは null）。卓主以外の希望国は本人にしか返らない（ほかの人には null） */
  requested_power: PowerCode | null;
  /** 担当国（開始前は null） */
  power: PowerCode | null;
  /** 担当国が滅亡しているか（担当国がない・開戦前夜・感想戦は false） */
  is_eliminated: boolean;
}

/** 卓の詳細（GET /games/{uuid}） */
export interface GameDetail {
  game_uuid: string;
  game_number: number | null;
  status: GameStatus;
  /** これまでのシーズン（"ready" / "1901s" / "1901f" / "debrief"） */
  seasons: string[];
  /** 現在のフェイズ種別 */
  phase_kind: "ready" | "main" | "retreat" | "adjustment" | "debrief";
  /** 次回更新日時（JST、"YYYY-MM-DD HH:mm"） */
  next_update_at: string | null;
  /** 鍵卓か */
  is_private: boolean;
  /** 見ているユーザーがその卓の卓主か */
  is_owner: boolean;
  regulation: GameRegulation;
  /** 開始日時（JST、"YYYY-MM-DD HH:mm"） */
  start_at: string;
  /** 参加者（卓主を含む、参加申請順） */
  players: GamePlayer[];
  /** 見ているユーザーがその卓に参加（申請）済みか */
  is_joined: boolean;
  /** 卓主が和平終了（講和）を宣言しているか（卓主の無政府化で自動的に立った場合も true） */
  draw_proposal: boolean;
  /** 卓主が書く募集情報のコメント（改行あり、最大 GAME_COMMENT_MAX_LENGTH 文字）。未記入は null */
  comment: string | null;
}

/** 募集情報のコメントの上限（文字数） */
export const GAME_COMMENT_MAX_LENGTH = 500;

/** コメントの文字数（絵文字などのサロゲートペアも 1 文字と数える） */
export const commentLength = (comment: string) => [...comment].length;

/** 送るときのコメント（前後の空白・改行を落とす。空なら null） */
export const normalizeComment = (comment: string) => comment.trim() || null;

/** コメントの入力の問題。なければ undefined */
export const commentError = (comment: string) =>
  commentLength(comment.trim()) > GAME_COMMENT_MAX_LENGTH
    ? `コメントは ${GAME_COMMENT_MAX_LENGTH} 文字以内で入力してください`
    : undefined;

/** 参加者を受け付けている（開始前で募集中の）卓か */
export const isRecruiting = (game: Pick<GameDetail, "status">) =>
  game.status === "preparing";

/** 卓ヘッダ用の卓番号（"#001"）。採番前は null */
export const gameNumberLabel = (game: Pick<GameDetail, "game_number">) =>
  game.game_number == null
    ? null
    : `#${String(game.game_number).padStart(3, "0")}`;

/** ユーザーの表示名（Discord の表示名、なければユーザー名） */
export const displayName = (
  user: Pick<GamePlayerUser, "username" | "global_name">,
) => user.global_name ?? user.username;

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** "2026-11-25" → "2026 年 11 月 25 日（水）" */
export const formatDateJa = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${y} 年 ${m} 月 ${d} 日（${weekday}）`;
};

/** "2026-11-25" → "11 月 25 日 (水)"（チャットの日付の区切り） */
export const formatMonthDayJa = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m} 月 ${d} 日 (${weekday})`;
};

/** "2026-11-25 09:00" → "2026 年 11 月 25 日（水） 9:00" */
export const formatDateTimeJa = (value: string) => {
  const [date, time = "0:00"] = value.split(" ");
  const [h, m] = time.split(":");
  return `${formatDateJa(date)} ${Number(h)}:${m}`;
};

/** "1901s" → "1901 年春"、"ready" → "開戦前夜" などのシーズン表示名 */
export const seasonLabel = (season: string) => {
  if (season === "ready") return "開戦前夜";
  if (season === "debrief") return "感想戦";
  const m = /^(\d{4})([sf])$/.exec(season);
  if (!m) return season;
  return `${m[1]} 年${m[2] === "s" ? "春" : "秋"}`;
};

/**
 * 終わった卓（Closed・Aborted）か。
 * Solo・Draw は感想戦の最中なので、まだ終わっていない扱い
 */
export const isEnded = (game: Pick<GameDetail, "status">) =>
  game.status === "closed" || game.status === "aborted";

/**
 * 卓のページを検索結果に載せてよいか。終了した卓の一覧（/games/closed）に出る卓
 * （感想戦中とクローズ済み）だけ載せる。進行中の卓と、どこからもリンクされない中止の卓は載せない
 */
export const isIndexableGame = (game: Pick<GameDetail, "status">) =>
  game.status === "finished" ||
  game.status === "solo" ||
  game.status === "draw" ||
  game.status === "closed";

/** 最後に遊んだシーズン（開戦前夜・感想戦を除く。例: "1909f"）。まだ始まっていなければ null */
export const lastPlayedSeason = (game: Pick<GameDetail, "seasons">) =>
  game.seasons.filter((season) => !isOffGameSeason(season)).at(-1) ?? null;

/**
 * 卓主が次回更新時刻を変えられるフェイズ（開戦前夜・メインフェイズ・感想戦）。変えられなければ null。
 * 開戦前夜は、募集中（期限を延ばして募集を続ける）と開始待ちの両方。
 * 撤退・調整フェイズは、直後のメインフェイズで直せるので変えられない
 */
export const ownerPhaseOf = (
  game: Pick<GameDetail, "status" | "phase_kind">,
): "ready" | "main" | "debrief" | null => {
  if (isEnded(game)) return null;
  if (
    (game.status === "preparing" || game.status === "ready") &&
    game.phase_kind === "ready"
  )
    return "ready";
  if (game.status === "in_progress" && game.phase_kind === "main")
    return "main";
  if (game.phase_kind === "debrief") return "debrief";
  return null;
};

/**
 * まだ発言が増えるシーズンか（終わっていない卓の現在のシーズン）。
 * 終わったシーズンは更新されないので、SSE はこれが true のときだけつなぐ
 */
export const isLiveSeason = (
  game: Pick<GameDetail, "status" | "seasons">,
  season: string | null,
) => !isEnded(game) && season != null && season === game.seasons.at(-1);

/** フェイズ種別（GET /games/{uuid} の phase_kind） */
export type PhaseKind = GameDetail["phase_kind"];

/** チャットに書き込めないフェイズ（撤退・調整）の名前。書き込めるフェイズなら null */
export const chatClosedPhaseLabel = (phaseKind: PhaseKind) =>
  phaseKind === "retreat"
    ? "撤退フェイズ"
    : phaseKind === "adjustment"
      ? "調整フェイズ"
      : null;

/**
 * チャットに書き込めるシーズンか（まだ発言が増えるシーズンで、撤退・調整フェイズでない）。
 * 書き込めなければ、参加者もログビューアーで見る
 */
export const isWritableSeason = (
  game: Pick<GameDetail, "status" | "seasons" | "phase_kind">,
  season: string | null,
) =>
  isLiveSeason(game, season) && chatClosedPhaseLabel(game.phase_kind) == null;

/** 国ごとの密談がないシーズン（開戦前夜・感想戦）か */
export const isOffGameSeason = (season: string | null) =>
  season === "ready" || season === "debrief";

/**
 * 卓一覧から開いたときに最初に出すページ。
 * - 募集中：卓情報
 * - 開戦前夜・感想戦：オープンチャンネル（第三者はチャンネル画面からログビューアーに移る）
 * - 進行中のメインフェイズ：オープンチャンネル（第三者はチャンネル画面からログビューアーに移る）
 * - 進行中の撤退・調整フェイズ：命令（このあいだはチャットに書き込めず、命令画面が参加者のメイン画面）
 * - 閉鎖（感想戦が終わった卓）：開戦前夜のチャット（ログビューアー。最初から読めるように）
 * - 中止：始まる前に中止した卓は卓情報、始まってから中止した卓はチャット（ログビューアー）
 */
export const gameEntryPath = (
  game: Pick<GameDetail, "game_uuid" | "status" | "phase_kind" | "seasons">,
) => {
  const base = `/games/${game.game_uuid}`;
  switch (game.status) {
    case "ready":
    case "solo":
    case "draw":
    case "finished":
      return `${base}/chat/open`;
    case "in_progress":
      return game.phase_kind === "retreat" || game.phase_kind === "adjustment"
        ? `${base}/orders`
        : `${base}/chat/open`;
    case "closed":
      return `${base}/chat?season=ready`;
    case "aborted":
      return game.seasons.some((season) => season !== "ready")
        ? `${base}/chat`
        : base;
    default:
      return base;
  }
};

/** フェイズの名前（卓ヘッダに出す）。開戦前夜・感想戦は null（シーズン名だけで分かる） */
export const phaseLabel = (phaseKind: PhaseKind) => {
  switch (phaseKind) {
    case "main":
      return "メインフェイズ";
    case "retreat":
      return "撤退フェイズ";
    case "adjustment":
      return "調整フェイズ";
    default:
      return null;
  }
};
