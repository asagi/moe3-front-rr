import { data, redirect, useFetcher } from "react-router";
import { GameInfoView } from "~/components/game-info/GameInfoView";
import {
  ApiError,
  type ApiAuth,
  joinGame,
  putGameComment,
} from "~/lib/api.server";
import { discordLoginPath } from "~/lib/auth";
import { OPEN_CHANNEL_ID, chatPath } from "~/lib/chat";
import {
  type GameDetail,
  POWERS,
  commentError,
  normalizeComment,
} from "~/lib/game";
import { joinErrorMessage, requireGame } from "~/lib/game.server";
import { meContext } from "~/lib/me.server";
import type { GameRouteHandle } from "./games.$gameUuid";
import { gamePageTitle } from "~/lib/site";
import type { Route } from "./+types/games.$gameUuid._index";

export const handle: GameRouteHandle = { gameTitle: "卓情報" };

export function meta({ matches }: Route.MetaArgs) {
  return [{ title: gamePageTitle(matches, "卓情報") }];
}

/** 卓の詳細はレイアウトのミドルウェアで取得済み */
export async function loader({ context }: Route.LoaderArgs) {
  const game = requireGame(context);
  const state = context.get(meContext);
  return { game, loggedIn: state.kind === "ok" };
}

/** 参加登録の失敗（成功したらオープンチャンネルへ移るので、結果は返さない） */
type JoinResult = { error: string };

/** コメントの保存の結果 */
type CommentResult = { ok: true } | { error: string };

/** コメントの保存の API エラーの文言 */
const commentErrorMessage = (e: ApiError) => {
  switch (e.code) {
    case "forbidden":
      return "コメントは卓主だけが書き換えられます。";
    case "not_found":
      return "卓が見つかりませんでした。";
    case "invalid_request":
      return `入力が正しくありません（${e.message}）`;
    default:
      return `保存に失敗しました（${e.code}）: ${e.message}`;
  }
};

/** 卓主のコメントの「保存する」 */
const saveComment = async (game: GameDetail, auth: ApiAuth, formData: FormData) => {
  if (!game.is_owner) {
    return data<CommentResult>(
      { error: "コメントは卓主だけが書き換えられます。" },
      { status: 403 },
    );
  }
  const comment = String(formData.get("comment") ?? "");
  const invalid = commentError(comment);
  if (invalid) return data<CommentResult>({ error: invalid }, { status: 400 });
  try {
    await putGameComment(game.game_uuid, normalizeComment(comment), auth);
    return data<CommentResult>({ ok: true });
  } catch (e) {
    if (e instanceof ApiError) {
      return data<CommentResult>({ error: commentErrorMessage(e) }, { status: e.status });
    }
    throw e;
  }
};

/** 参加登録フォームの「申請する」と、卓主のコメントの「保存する」（intent: "comment"）で呼ばれる */
export async function action({ request, params, context }: Route.ActionArgs) {
  const state = context.get(meContext);
  if (state.kind !== "ok") {
    return data<JoinResult>(
      { error: "ログイン情報を確認できませんでした。もう一度ログインしてください。" },
      { status: 401 },
    );
  }

  const formData = await request.formData();
  if (formData.get("intent") === "comment") {
    return saveComment(requireGame(context), state.auth, formData);
  }

  const power = String(formData.get("requestedPower") ?? "");
  const keyword = String(formData.get("keyword") ?? "").trim();
  if (power && !POWERS.some((p) => p.code === power)) {
    return data<JoinResult>({ error: "希望国の指定が不正です。" }, { status: 400 });
  }

  try {
    await joinGame(
      params.gameUuid,
      { requested_power: power || null, keyword: keyword || null },
      state.auth,
    );
    // 参加したら、挨拶などに気づけるようオープンチャンネルへ移る
    // （初めて開いた時点の発言は既読になるので、未読の印では気づけない）
    return redirect(chatPath(params.gameUuid, null, OPEN_CHANNEL_ID));
  } catch (e) {
    if (e instanceof ApiError) {
      return data<JoinResult>({ error: joinErrorMessage(e) }, { status: e.status });
    }
    throw e;
  }
}

export default function GameInfo({ loaderData }: Route.ComponentProps) {
  const fetcher = useFetcher<typeof action>();
  const commentFetcher = useFetcher<typeof action>();
  const errorOf = (result: typeof fetcher.data) =>
    result && "error" in result ? result.error : null;

  return (
    <GameInfoView
      game={loaderData.game}
      loggedIn={loaderData.loggedIn}
      joinSubmitting={fetcher.state !== "idle"}
      joinError={errorOf(fetcher.data)}
      onJoin={(values) => {
        fetcher.submit(
          { requestedPower: values.requestedPower, keyword: values.keyword },
          { method: "post" },
        );
      }}
      onLogin={() => {
        window.location.href = discordLoginPath();
      }}
      commentSubmitting={commentFetcher.state !== "idle"}
      commentError={errorOf(commentFetcher.data)}
      onSaveComment={(comment) => {
        commentFetcher.submit({ intent: "comment", comment }, { method: "post" });
      }}
    />
  );
}
