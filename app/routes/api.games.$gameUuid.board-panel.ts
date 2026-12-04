import { data } from "react-router";
import { ApiError, getBoard, getSeasonResult } from "~/lib/api.server";
import { isOffGameSeason } from "~/lib/game";
import { getApiAuth, getSessionStorage } from "~/lib/session.server";
import type { Route } from "./+types/api.games.$gameUuid.board-panel";

/**
 * チャット画面の地図に出す、シーズンの盤面と結果（GET ?season=1901f）。
 * 地図ボタンを押したときにすぐ出せるよう、チャンネル画面を開いたあとにブラウザから読む。
 * current（今のメインフェイズのシーズン。?current=1902s）があれば、ユニットと占領情報は今の盤面のものにする
 * （卓主が盤面の編集で足した・消したユニットは、今のフェイズの盤面にしか入っていないため）
 */
export async function loader({ request, params }: Route.LoaderArgs) {
  const searchParams = new URL(request.url).searchParams;
  const season = searchParams.get("season");
  const current = searchParams.get("current");
  if (!season) return data(null, { status: 400 });
  const auth = getApiAuth(
    await getSessionStorage().getSession(request.headers.get("Cookie")),
  );
  try {
    const [board, result, now] = await Promise.all([
      getBoard(params.gameUuid, auth, season),
      // 開戦前夜と感想戦には命令がない
      isOffGameSeason(season)
        ? Promise.resolve(null)
        : getSeasonResult(params.gameUuid, season),
      current ? getBoard(params.gameUuid, auth) : Promise.resolve(null),
    ]);
    // 画面を開いたあとにフェイズが進んでいたら、今の盤面は使わない
    if (now && now.season === current && now.phase_kind === "main") {
      // 直前のシーズンの盤面になかったユニット（盤面の編集で足したもの）。地図で増設と同じ〇を付ける
      const added = now.units
        .filter(
          (u) =>
            !board.units.some(
              (p) =>
                p.power === u.power &&
                p.kind === u.kind &&
                p.location === u.location,
            ),
        )
        .map((u) => u.location);
      return data({
        board: { ...board, units: now.units, territories: now.territories },
        result,
        added,
      });
    }
    return data({ board, result, added: [] });
  } catch (e) {
    if (e instanceof ApiError) return data(null, { status: e.status });
    throw e;
  }
}
