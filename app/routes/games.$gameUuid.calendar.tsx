import { useRouteLoaderData } from "react-router";
import { SeasonCalendar } from "~/components/calendar/SeasonCalendar";
import { chatPath } from "~/lib/chat";
import { isEnded } from "~/lib/game";
import { requireGame, resolveSeason } from "~/lib/game.server";
import type { GameRouteHandle, loader as gameLoader } from "./games.$gameUuid";
import { gamePageTitle } from "~/lib/site";
import type { Route } from "./+types/games.$gameUuid.calendar";

export const handle: GameRouteHandle = { gameTitle: "カレンダー", seasonal: "calendar" };

export function meta({ matches }: Route.MetaArgs) {
  return [{ title: gamePageTitle(matches, "カレンダー") }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const game = requireGame(context);
  return {
    gameUuid: game.game_uuid,
    seasons: game.seasons,
    phaseKind: game.phase_kind,
    ended: isEnded(game),
    selected: resolveSeason(request, game),
  };
}

/**
 * カレンダー。開戦前夜から現在までのシーズンを並べ、選ぶとそのシーズンのチャットに移る
 * （最新のシーズンは外交の入口（オープンチャンネルかログビューアー）。
 * 過去のシーズンはログビューアー）
 */
export default function GameCalendar({ loaderData }: Route.ComponentProps) {
  const { gameUuid, seasons, phaseKind, ended, selected } = loaderData;
  const latest = seasons.at(-1);
  const latestChatPath = useRouteLoaderData<typeof gameLoader>(
    "routes/games.$gameUuid",
  )?.latestChatPath;
  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-3 px-3 py-4">
      {seasons.length === 0 ? (
        <p className="rounded-md border border-dashed border-gray-300 px-3 py-4 text-center text-sm text-gray-600">
          まだシーズンがありません。卓が始まると、ここからシーズンを選べます。
        </p>
      ) : (
        <>
          <p className="text-center text-xs text-gray-600">
            シーズンを選ぶと、そのシーズンのチャットを開きます
          </p>
          <SeasonCalendar
            seasons={seasons}
            selected={selected}
            phaseKind={phaseKind}
            ended={ended}
            hrefFor={(season) =>
              season === latest
                ? (latestChatPath ?? chatPath(gameUuid, null))
                : chatPath(gameUuid, season)
            }
          />
        </>
      )}
    </section>
  );
}
