import { Form, data, useSubmit } from "react-router";
import { OrderSubmissionList } from "~/components/order-log/OrderSubmissionList";
import { ApiError, getOrderSubmissions } from "~/lib/api.server";
import { POWERS, type PowerCode, seasonLabel } from "~/lib/game";
import { requireGame } from "~/lib/game.server";
import { meContext } from "~/lib/me.server";
import type { OrderSubmission } from "~/lib/order-log";
import type { GameRouteHandle } from "./games.$gameUuid";
import { gamePageTitle } from "~/lib/site";
import type { Route } from "./+types/games.$gameUuid.order-log";

export const handle: GameRouteHandle = { gameTitle: "確定ログ" };

export function meta({ matches }: Route.MetaArgs) {
  return [{ title: gamePageTitle(matches, "確定ログ") }];
}

/** シーズンの選択で「すべて」を表す値 */
const ALL = "all";

/**
 * 命令の確定の履歴。管理者モードの管理者だけが開ける（視点変更中・第三者表示中も開ける）。
 * ?season= で絞り込み（既定は最新のシーズン、all ならすべて）、?power= で国を絞り込む
 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const state = context.get(meContext);
  if (state.kind !== "ok" || !state.adminMode) {
    throw data("ページが見つかりませんでした", { status: 404 });
  }
  const game = requireGame(context);
  const params = new URL(request.url).searchParams;

  // 命令を出すシーズン（開戦前夜・感想戦を除く）を新しい順に
  const seasons = game.seasons.filter((s) => /^\d{4}[sf]$/.test(s)).reverse();
  const requestedSeason = params.get("season");
  const season =
    requestedSeason === ALL
      ? ALL
      : requestedSeason != null && seasons.includes(requestedSeason)
        ? requestedSeason
        : (seasons[0] ?? ALL);
  const requestedPower = params.get("power");
  const power = POWERS.some((p) => p.code === requestedPower)
    ? (requestedPower as PowerCode)
    : null;

  let submissions: OrderSubmission[] | null = null;
  let error: string | null = null;
  try {
    // 視点変更中でも、管理者本人として取る
    const res = await getOrderSubmissions(
      game.game_uuid,
      state.auth.accessToken,
      season === ALL ? null : season,
    );
    submissions = power
      ? res.submissions.filter((s) => s.power === power)
      : res.submissions;
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    error = `確定ログを取得できませんでした（${e.status} ${e.code}）`;
  }

  return {
    faceType: game.regulation.face_type,
    seasons,
    season,
    power,
    submissions,
    error,
  };
}

/** 命令の確定の履歴（管理者用） */
export default function GameOrderLog({ loaderData }: Route.ComponentProps) {
  const { faceType, seasons, season, power, submissions, error } = loaderData;
  const submit = useSubmit();
  const selectClass =
    "rounded border border-gray-300 bg-white px-2 py-1 text-sm";

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-3 px-3 py-4">
      <p className="text-xs text-gray-600">
        命令の確定（成功・失敗とも）の記録です。新しい順に出します。
      </p>
      {/* 戻る・進むで条件が変わったら、選択リストを URL に合わせ直す */}
      <Form
        key={`${season}-${power ?? ""}`}
        method="get"
        className="flex flex-wrap items-center gap-2"
        onChange={(e) => void submit(e.currentTarget)}
      >
        <label className="flex items-center gap-1 text-sm">
          シーズン
          <select name="season" defaultValue={season} className={selectClass}>
            {seasons.map((s) => (
              <option key={s} value={s}>
                {seasonLabel(s)}
              </option>
            ))}
            <option value={ALL}>すべて</option>
          </select>
        </label>
        <label className="flex items-center gap-1 text-sm">
          国
          <select name="power" defaultValue={power ?? ""} className={selectClass}>
            <option value="">すべて</option>
            {POWERS.map((p) => (
              <option key={p.code} value={p.code}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <noscript>
          <button type="submit" className={selectClass}>
            絞り込む
          </button>
        </noscript>
      </Form>
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : (
        <OrderSubmissionList
          faceType={faceType}
          submissions={submissions ?? []}
        />
      )}
    </section>
  );
}
