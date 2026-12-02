import { data } from "react-router";
import { ApiError, getBoard, getSeasonResult } from "~/lib/api.server";
import { isOffGameSeason } from "~/lib/game";
import { getApiAuth, getSessionStorage } from "~/lib/session.server";
import type { Route } from "./+types/api.games.$gameUuid.board-panel";

/**
 * チャット画面の地図に出す、シーズンの盤面と結果（GET ?season=1901f）。
 * 地図ボタンを押したときにすぐ出せるよう、チャンネル画面を開いたあとにブラウザから読む
 */
export async function loader({ request, params }: Route.LoaderArgs) {
  const season = new URL(request.url).searchParams.get("season");
  if (!season) return data(null, { status: 400 });
  const auth = getApiAuth(
    await getSessionStorage().getSession(request.headers.get("Cookie")),
  );
  try {
    const [board, result] = await Promise.all([
      getBoard(params.gameUuid, auth, season),
      // 開戦前夜と感想戦には命令がない
      isOffGameSeason(season)
        ? Promise.resolve(null)
        : getSeasonResult(params.gameUuid, season),
    ]);
    return data({ board, result });
  } catch (e) {
    if (e instanceof ApiError) return data(null, { status: e.status });
    throw e;
  }
}
