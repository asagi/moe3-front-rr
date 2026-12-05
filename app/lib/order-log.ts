import { type PowerCode, phaseLabel } from "~/lib/game";
import type { OrderInput, OrderPhaseKind } from "~/lib/orders";

// 命令の確定の履歴（確定ログ）。管理者モードの管理者だけが見る。
// API の形は moe3-server-rust/docs/api/games-game-uuid-order-submissions__get.md に合わせている。
// game_uuid が UUID でない 400 と、ボディが JSON として読めない 422、認証に失敗した 401 は履歴に残らない。

/** 履歴に出すユーザー（Discord のユーザー ID は返らない。見つからないユーザーは username が空文字） */
export interface OrderSubmissionUser {
  username: string;
  global_name: string | null;
  avatar_url: string | null;
}

/** 命令の確定 1 回分（GET /games/{uuid}/order-submissions の submissions の要素） */
export interface OrderSubmission {
  id: number;
  /** 受けた時刻（JST、"YYYY-MM-DD HH:mm:ss"） */
  created_at: string;
  /** 命令を確定したユーザー（視点変更中なら切り替え先） */
  user: OrderSubmissionUser;
  /** 視点変更で実際に操作した管理者。視点変更していなければ null */
  actor: OrderSubmissionUser | null;
  /** 担当国。分からないときは null */
  power: PowerCode | null;
  /** フロントが見ていたシーズンとフェイズ（リクエストボディの値を送られたまま） */
  season: string;
  phase_kind: OrderPhaseKind | (string & {});
  /** 返した HTTP ステータス */
  status: number;
  /** 失敗したときのエラーコード。成功なら null */
  error_code: string | null;
  /** 送られた命令。読めなかったときは null */
  orders: OrderInput[] | null;
}

export interface OrderSubmissionsResponse {
  submissions: OrderSubmission[];
}

/** 確定に成功したか */
export const isSubmissionSucceeded = (s: Pick<OrderSubmission, "status">) =>
  s.status >= 200 && s.status < 300;

/** 失敗したときの理由の表示（エラーコードごと。知らないコードはそのまま出す） */
export const submissionErrorLabel = (
  s: Pick<OrderSubmission, "status" | "error_code">,
) => {
  switch (s.error_code) {
    case "phase_conflict":
      return "フェイズ違い";
    case "invalid_order":
      return "候補にない命令";
    case "forbidden":
      return "権限なし";
    case "not_found":
      return "卓なし";
    case "repository_error":
      return "サーバー障害";
    case null:
      return `HTTP ${s.status}`;
    default:
      return s.error_code;
  }
};

/** フェイズの表示（知らない値はそのまま出す） */
export const submissionPhaseLabel = (s: Pick<OrderSubmission, "phase_kind">) =>
  phaseLabel(s.phase_kind as OrderPhaseKind) ?? s.phase_kind;

/** ユーザーの表示（見つからないユーザーは username が空文字） */
export const submissionUserLabel = (user: OrderSubmissionUser) =>
  user.username ? `@${user.username}` : "（不明なユーザー）";
