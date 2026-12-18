import { requireEnv } from "~/lib/env.server";
import type { BoardSnapshot, UnitKind } from "~/lib/board";
import type { ChatMessage } from "~/lib/chat";
import type { GameDetail, GameSummary } from "~/lib/game";
import type { OrderSubmissionsResponse } from "~/lib/order-log";
import type { OrdersResponse, PutOrdersBody, SeasonResult } from "~/lib/orders";
import type { ReadState } from "~/lib/read-state";

/** API サーバーが返すエラー形式 */
export interface ApiErrorBody {
  code: string;
  message: string;
  /** 命令の確定（PUT /orders）の invalid_order で、だめだった命令の対象地域 */
  location?: string;
}

/** API サーバーがエラーを返したときの例外 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** だめだった命令の対象地域（PUT /orders の invalid_order のみ） */
    readonly location: string | null = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const request = async <T>(path: string, init: RequestInit): Promise<T> => {
  const res = await fetch(new URL(path, requireEnv("API_BASE_URL")), init);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(
      res.status,
      body?.code ?? "unknown",
      body?.message ?? `API エラー: ${res.status}`,
      body?.location ?? null,
    );
  }
  return (await res.json()) as T;
};

/** 認証が必要な API の呼び出しに使う情報 */
export interface ApiAuth {
  accessToken: string;
  /** 管理者が「視点変更」で成り代わるユーザーの Discord ユーザー名。未設定なら本人として呼ぶ */
  impersonateUsername?: string | null;
  /**
   * 管理者として、進行中の卓の発言を伏せずにすべて受け取るか（X-Admin-View: all）。
   * 管理者モード中で「管理人」の視点のときだけ true。視点変更と同時には使わない
   */
  adminViewAll?: boolean;
}

/** 成り代わり先の指定が不正なときに API が返すエラーコード */
export const IMPERSONATE_ERROR_CODES = [
  "invalid_impersonate_user_name",
  "impersonate_user_not_found",
];

/** 成り代わり先の指定が原因のエラーか */
export const isImpersonateError = (e: unknown): e is ApiError =>
  e instanceof ApiError && IMPERSONATE_ERROR_CODES.includes(e.code);

const authHeaders = ({
  accessToken,
  impersonateUsername,
  adminViewAll,
}: ApiAuth) => {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
  };
  if (impersonateUsername) {
    headers["X-Impersonate-User-Name"] = impersonateUsername;
  } else if (adminViewAll) {
    headers["X-Admin-View"] = "all";
  }
  return headers;
};

export interface User {
  uuid: string;
  discord_user_id: string;
  username: string;
  global_name: string | null;
  avatar_hash: string | null;
  avatar_url: string | null;
  is_admin: boolean;
}

export interface AuthLoginResponse {
  access_token: string;
  user: User;
}

/** POST /auth/login: Discord アクセストークンでログインする */
export const login = (discordAccessToken: string) =>
  request<AuthLoginResponse>("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ discord_access_token: discordAccessToken }),
  });

export interface UserMe {
  discord_user_id: string;
  username: string;
  global_name: string | null;
  avatar_url: string | null;
  /** 管理者か（視点変更中は切り替え先のユーザーの値）。API が返すまでは未定義 */
  is_admin?: boolean;
}

/** GET /users/me: ログイン中ユーザーのプロフィールを取得する */
export const getMe = (auth: ApiAuth) =>
  request<UserMe>("/users/me", { headers: authHeaders(auth) });

export interface ListGamesParams {
  /** active: 感想戦（Solo・Draw）・Closed・Aborted 以外 / closed: 感想戦と Closed / aborted。未指定なら active */
  status?: "active" | "closed" | "aborted";
  /** 参加している卓で絞り込む Discord ユーザー ID（指定時は認証必須） */
  user?: string;
  page?: number;
  /** 1〜100（デフォルト 20） */
  per_page?: number;
}

export interface ListGamesResponse {
  games: GameSummary[];
  total: number;
  page: number;
  per_page: number;
}

/** GET /games: 卓一覧を取得する（user を指定するときは auth が必須） */
export const listGames = (params: ListGamesParams, auth?: ApiAuth | null) => {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value != null) query.set(key, String(value));
  }
  return request<ListGamesResponse>(`/games?${query}`, {
    headers: auth ? authHeaders(auth) : {},
  });
};

export interface CreateGameBody {
  /** 1 = 娘, 2 = 旗 */
  face_type: 1 | 2;
  /** 1 = 定時進行, 2 = 合意進行（省略時は定時進行） */
  progress_mode: 1 | 2;
  /** 1 = 短期（メインフェイズ 30 分）, 2 = 標準（メインフェイズ 24 時間） */
  duration_type: 1 | 2;
  /** 開始日（JST、"YYYY-MM-DD"） */
  start_date: string;
  /** 開始時刻の時（JST、0〜23） */
  first_period_hour: number;
  /** 希望国の 1 文字コード。希望なしは null */
  requested_power: string | null;
  /** 鍵卓のキーワード（英数字のみ）。鍵なしは null */
  keyword: string | null;
  /** 募集情報のコメント（前後の空白を落としたもの、500 文字まで）。未記入は null */
  comment: string | null;
}

export interface CreateGameResponse {
  game_uuid: string;
  owner_user_uuid: string;
  requested_power: string | null;
}

/** POST /games: 新しい卓（募集）を作成する */
export const createGame = (body: CreateGameBody, auth: ApiAuth) =>
  request<CreateGameResponse>("/games", {
    method: "POST",
    headers: { ...authHeaders(auth), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/** GET /games/{uuid} のレスポンス */
export interface GetGameResponse {
  game: GameDetail;
}

/** GET /games/{uuid}: 卓の詳細を取得する（auth を付けると is_owner が入る） */
export const getGame = (gameUuid: string, auth?: ApiAuth | null) =>
  request<GetGameResponse>(`/games/${encodeURIComponent(gameUuid)}`, {
    headers: auth ? authHeaders(auth) : {},
  });

export interface JoinGameBody {
  /** 希望国の 1 文字コード。希望なしは null */
  requested_power: string | null;
  /** 鍵卓のキーワード。鍵なしは null */
  keyword: string | null;
}

export interface JoinGameResponse {
  game_uuid: string;
  user_uuid: string;
  requested_power: string | null;
}

/** POST /games/{uuid}/players: 卓に参加を申請する */
export const joinGame = (gameUuid: string, body: JoinGameBody, auth: ApiAuth) =>
  request<JoinGameResponse>(`/games/${encodeURIComponent(gameUuid)}/players`, {
    method: "POST",
    headers: { ...authHeaders(auth), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export interface GetGameLogsResponse {
  messages: ChatMessage[];
}

/**
 * GET /games/{uuid}/logs/{season}: シーズンの外交メッセージを取得する。
 * 進行中の卓では、見ている人の権限で内容が絞られる（他国間の密談は masked）
 * @param after 指定すると、このメッセージより後のものだけ返す
 */
export const getGameLogs = (
  gameUuid: string,
  season: string,
  auth?: ApiAuth | null,
  after?: string,
) => {
  const query = after ? `?${new URLSearchParams({ after })}` : "";
  return request<GetGameLogsResponse>(
    `/games/${encodeURIComponent(gameUuid)}/logs/${encodeURIComponent(season)}${query}`,
    { headers: auth ? authHeaders(auth) : {} },
  );
};

export interface PostMessageBody {
  kind: "public" | "confidential" | "personal";
  /** confidential のときだけ必須。宛先の国コード（自国を含めない） */
  recipients: string[] | null;
  /** 本文（最大 2000 文字） */
  context: string;
  /** 管理人発言か（管理者本人のみ。視点変更中は不可） */
  as_admin: boolean;
}

/** POST /games/{uuid}/messages: 発言する。作ったメッセージを返す */
export const postMessage = (
  gameUuid: string,
  body: PostMessageBody,
  auth: ApiAuth,
) =>
  request<ChatMessage>(`/games/${encodeURIComponent(gameUuid)}/messages`, {
    method: "POST",
    headers: { ...authHeaders(auth), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/** GET /games/{uuid}/read-state: チャットの既読の位置を取得する（記録がなければ since: null） */
export const getReadState = (gameUuid: string, auth: ApiAuth) =>
  request<ReadState>(`/games/${encodeURIComponent(gameUuid)}/read-state`, {
    headers: authHeaders(auth),
  });

/**
 * PUT /games/{uuid}/read-state/since: 初めて開いた時点の既読の位置を記録する（記録済みなら何もしない）。
 * 発言がなければ null（すべての発言が未読になる）。視点変更中はサーバーが記録しない
 */
export const putReadStateSince = (
  gameUuid: string,
  messageUuid: string | null,
  auth: ApiAuth,
) =>
  request<ReadState>(
    `/games/${encodeURIComponent(gameUuid)}/read-state/since`,
    {
      method: "PUT",
      headers: { ...authHeaders(auth), "Content-Type": "application/json" },
      body: JSON.stringify({ message_uuid: messageUuid }),
    },
  );

/**
 * PUT /games/{uuid}/read-state/channels/{channel_id}: チャンネルの既読の位置を進める
 * （新しい ID のときだけ進む）。視点変更中はサーバーが記録しない
 */
export const putReadStateChannel = (
  gameUuid: string,
  channelId: string,
  messageUuid: string,
  auth: ApiAuth,
) =>
  request<ReadState>(
    `/games/${encodeURIComponent(gameUuid)}/read-state/channels/${encodeURIComponent(channelId)}`,
    {
      method: "PUT",
      headers: { ...authHeaders(auth), "Content-Type": "application/json" },
      body: JSON.stringify({ message_uuid: messageUuid }),
    },
  );

/**
 * GET /games/{uuid}/messages/stream: 新しいメッセージの SSE を開く。
 * レスポンスをそのまま返すので、呼び出し側でブラウザへ中継する
 */
export const openMessageStream = (
  gameUuid: string,
  auth: ApiAuth | null,
  options: {
    lastEventId?: string | null;
    after?: string | null;
    signal?: AbortSignal;
  },
) => {
  const headers: Record<string, string> = {
    Accept: "text/event-stream",
    ...(auth ? authHeaders(auth) : {}),
  };
  if (options.lastEventId) headers["Last-Event-ID"] = options.lastEventId;
  const query = options.after
    ? `?${new URLSearchParams({ after: options.after })}`
    : "";
  return fetch(
    new URL(
      `/games/${encodeURIComponent(gameUuid)}/messages/stream${query}`,
      requireEnv("API_BASE_URL"),
    ),
    { headers, signal: options.signal },
  );
};

/* ---- 盤面の編集（卓主と管理者） ---- */

const adminGamePath = (
  gameUuid: string,
  kind: "units" | "territories",
  code: string,
) =>
  `/admin/games/${encodeURIComponent(gameUuid)}/${kind}/${encodeURIComponent(code)}`;

/**
 * GET /games/{uuid}/board: 盤面（ユニット配置・占領情報・国ごとの状況）を取得する。
 * @param season 指定すればそのシーズンの最後のフェイズ、省略すれば最新フェイズ
 */
export const getBoard = (
  gameUuid: string,
  auth?: ApiAuth | null,
  season?: string | null,
) =>
  request<BoardSnapshot>(
    `/games/${encodeURIComponent(gameUuid)}/board${season ? `?${new URLSearchParams({ season })}` : ""}`,
    { headers: auth ? authHeaders(auth) : {} },
  );

/**
 * PUT /admin/games/{uuid}/units/{location}: ユニットを置く（同じ地域のユニットは置き換える）。
 * 新しいユニットには維持命令が付き、置き換えた古いユニットの命令は消える
 * @param season 最新フェイズのシーズン。食い違うと 409 phase_conflict
 */
export const putUnit = (
  gameUuid: string,
  location: string,
  unit: { power: string; kind: UnitKind },
  season: string,
  auth: ApiAuth,
) =>
  request<unknown>(adminGamePath(gameUuid, "units", location), {
    method: "PUT",
    headers: { ...authHeaders(auth), "Content-Type": "application/json" },
    body: JSON.stringify({ unit, season }),
  });

/** DELETE /admin/games/{uuid}/units/{location}: ユニットを消す（そのユニットの命令も消える） */
export const deleteUnit = (
  gameUuid: string,
  location: string,
  season: string,
  auth: ApiAuth,
) =>
  request<unknown>(
    `${adminGamePath(gameUuid, "units", location)}?${new URLSearchParams({ season })}`,
    { method: "DELETE", headers: authHeaders(auth) },
  );

/** PUT /admin/games/{uuid}/territories/{code}: 地域の占領国を設定する */
export const putTerritory = (
  gameUuid: string,
  code: string,
  power: string,
  season: string,
  auth: ApiAuth,
) =>
  request<unknown>(adminGamePath(gameUuid, "territories", code), {
    method: "PUT",
    headers: { ...authHeaders(auth), "Content-Type": "application/json" },
    body: JSON.stringify({ power, season }),
  });

/** DELETE /admin/games/{uuid}/territories/{code}: 地域の占領を解除する */
export const deleteTerritory = (
  gameUuid: string,
  code: string,
  season: string,
  auth: ApiAuth,
) =>
  request<unknown>(
    `${adminGamePath(gameUuid, "territories", code)}?${new URLSearchParams({ season })}`,
    { method: "DELETE", headers: authHeaders(auth) },
  );

/* ---- 命令 ---- */

/** GET /games/{uuid}/result/{season}: シーズンの命令と解決結果（進行中のフェイズの命令は空） */
export const getSeasonResult = (gameUuid: string, season: string) =>
  request<SeasonResult>(
    `/games/${encodeURIComponent(gameUuid)}/result/${encodeURIComponent(season)}`,
    { headers: {} },
  );

/** GET /games/{uuid}/orders: 自分の命令と候補（担当国のある参加者だけ。メイン・撤退・調整のみ） */
export const getOrders = (gameUuid: string, auth: ApiAuth) =>
  request<OrdersResponse>(`/games/${encodeURIComponent(gameUuid)}/orders`, {
    headers: authHeaders(auth),
  });

/** PUT /games/{uuid}/orders: 自分の命令を丸ごと置き換えて確定する。確定後の状態が返る */
export const putOrders = (
  gameUuid: string,
  body: PutOrdersBody,
  auth: ApiAuth,
) =>
  request<OrdersResponse>(`/games/${encodeURIComponent(gameUuid)}/orders`, {
    method: "PUT",
    headers: { ...authHeaders(auth), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/**
 * GET /games/{uuid}/order-submissions: 命令の確定の履歴（新しい順。トークンの本人が管理者のときだけ）。
 * 視点変更中でも本人として呼ぶので、auth にはアクセストークンだけを渡す
 * @param season そのシーズンの履歴だけ取る（省略時は全シーズン）
 */
export const getOrderSubmissions = (
  gameUuid: string,
  accessToken: string,
  season: string | null,
) => {
  const query = season ? `?${new URLSearchParams({ season })}` : "";
  return request<OrderSubmissionsResponse>(
    `/games/${encodeURIComponent(gameUuid)}/order-submissions${query}`,
    { headers: authHeaders({ accessToken }) },
  );
};

/** PUT /games/{uuid}/progress-consensus:即時進行への合意を表明・撤回する（合意進行の卓だけ） */
export const putProgressConsensus = (
  gameUuid: string,
  agreed: boolean,
  auth: ApiAuth,
) =>
  request<{ game_uuid: string; agreed: boolean }>(
    `/games/${encodeURIComponent(gameUuid)}/progress-consensus`,
    {
      method: "PUT",
      headers: { ...authHeaders(auth), "Content-Type": "application/json" },
      body: JSON.stringify({ agreed }),
    },
  );

/* ---- 卓主の操作 ---- */

/**
 * PUT /admin/games/{uuid}/next-update-at: 次回更新時刻を変える（延長・前倒し。卓主のみ・メインフェイズと感想戦のみ。
 * 開戦前夜は putGameStart で開始日と更新時刻をまとめて変える）。
 * 分は 5 分刻みで、今から 30 分より後だけ（30 分以内は 400 next_update_too_soon）
 * @param season 最新フェイズのシーズン（感想戦は "debrief"）。食い違うと 409 phase_conflict
 * @param nextUpdateAt JST の "YYYY-MM-DD HH:mm"
 * @param dryRun true なら保存せずに、検証と試算（その次のメインフェイズの期限）だけをする
 */
export const putNextUpdateAt = (
  gameUuid: string,
  season: string,
  nextUpdateAt: string,
  auth: ApiAuth,
  { dryRun = false }: { dryRun?: boolean } = {},
) =>
  request<{
    game_uuid: string;
    next_update_at: string;
    /** その次のメインフェイズの期限（撤退・調整がない場合）。感想戦は null */
    following_update_at: string | null;
  }>(`/admin/games/${encodeURIComponent(gameUuid)}/next-update-at`, {
    method: "PUT",
    headers: { ...authHeaders(auth), "Content-Type": "application/json" },
    body: JSON.stringify({
      season,
      next_update_at: nextUpdateAt,
      ...(dryRun ? { dry_run: true } : {}),
    }),
  });

/**
 * PUT /admin/games/{uuid}/start: 開戦前夜（募集中・開始待ち）に、開始日と更新時刻（毎日のメインフェイズ終了時刻）をまとめて変える（卓主のみ）。
 * 開始日時は今から 30 分より後だけ（30 分以内は 400 next_update_too_soon）。
 * 開戦前夜は next-update-at では変えられない（開始日時と毎日のメインフェイズ終了時刻がずれるため）
 * @param startDate JST の "YYYY-MM-DD"
 * @param firstPeriodHour JST の 0〜23 時
 * @param dryRun true なら保存せずに、検証と試算（1901 年春のメインフェイズの期限）だけをする
 */
export const putGameStart = (
  gameUuid: string,
  startDate: string,
  firstPeriodHour: number,
  auth: ApiAuth,
  { dryRun = false }: { dryRun?: boolean } = {},
) =>
  request<{
    game_uuid: string;
    start_at: string;
    next_update_at: string;
    /** 1901 年春のメインフェイズの期限 */
    following_update_at: string | null;
  }>(`/admin/games/${encodeURIComponent(gameUuid)}/start`, {
    method: "PUT",
    headers: { ...authHeaders(auth), "Content-Type": "application/json" },
    body: JSON.stringify({
      start_date: startDate,
      first_period_hour: firstPeriodHour,
      ...(dryRun ? { dry_run: true } : {}),
    }),
  });

/**
 * PUT /admin/games/{uuid}/comment: 募集情報のコメントを書き換える（卓主のみ・卓のどの状態でも）
 * @param comment 前後の空白を落としたもの（500 文字まで）。null で消す
 */
export const putGameComment = (
  gameUuid: string,
  comment: string | null,
  auth: ApiAuth,
) =>
  request<{ game_uuid: string; comment: string | null }>(
    `/admin/games/${encodeURIComponent(gameUuid)}/comment`,
    {
      method: "PUT",
      headers: { ...authHeaders(auth), "Content-Type": "application/json" },
      body: JSON.stringify({ comment }),
    },
  );

/**
 * PUT /admin/games/{uuid}/draw-proposal: 和平終了（講和）を宣言・撤回する（卓主のみ・メインフェイズのみ）
 * @param season 最新フェイズのシーズン。食い違うと 409 phase_conflict
 */
export const putDrawProposal = (
  gameUuid: string,
  season: string,
  drawProposal: boolean,
  auth: ApiAuth,
) =>
  request<{ game_uuid: string; draw_proposal: boolean }>(
    `/admin/games/${encodeURIComponent(gameUuid)}/draw-proposal`,
    {
      method: "PUT",
      headers: { ...authHeaders(auth), "Content-Type": "application/json" },
      body: JSON.stringify({ draw_proposal: drawProposal, season }),
    },
  );

/**
 * PUT /admin/games/{uuid}/progress-mode: 定時進行から合意進行に切り替える（卓主のみ・メインフェイズのみ）。
 * 合意進行から定時進行には戻せない
 */
export const putProgressModeConsensus = (
  gameUuid: string,
  season: string,
  auth: ApiAuth,
) =>
  request<{ game_uuid: string; progress_mode: "consensus" }>(
    `/admin/games/${encodeURIComponent(gameUuid)}/progress-mode`,
    {
      method: "PUT",
      headers: { ...authHeaders(auth), "Content-Type": "application/json" },
      body: JSON.stringify({ season }),
    },
  );
