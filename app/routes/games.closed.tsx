import { GameList } from "~/components/game-list/GameList";
import { GamePager, parsePage } from "~/components/game-list/GamePager";
import { listGames } from "~/lib/api.server";
import { meContext } from "~/lib/me.server";
import { shareCardMeta } from "~/lib/site";
import type { Route } from "./+types/games.closed";

const DESCRIPTION = "Diplomacy MOE で終了した卓と、その結果の一覧";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "終了した卓 | Diplomacy MOE" },
    { name: "description", content: DESCRIPTION },
    // X・Discord などにリンクを貼ったときのカード
    ...shareCardMeta({
      title: "終了した卓 | Diplomacy MOE",
      description: DESCRIPTION,
      path: "/games/closed",
    }),
  ];
}

/** 1 ページの件数 */
const PER_PAGE = 20;

/** 終了した卓（感想戦中・クローズ済み）を取得する。中止の卓は含めない。ゲストも見られる */
export async function loader({ request, context }: Route.LoaderArgs) {
  const page = parsePage(new URL(request.url).searchParams.get("page"));
  const state = context.get(meContext);
  // ログインしていれば付ける（is_owner が入る）。ゲストは認証なしで取る
  const auth = state.kind === "ok" ? state.auth : null;

  try {
    // 並び順は API に任せる（作成日時の新しい順）
    const res = await listGames(
      { status: "closed", page, per_page: PER_PAGE },
      auth,
    );
    return {
      page,
      totalPages: Math.max(1, Math.ceil(res.total / PER_PAGE)),
      games: res.games,
    };
  } catch (e) {
    console.error("終了した卓の一覧の取得に失敗しました", e);
    return { page, totalPages: 1, games: null };
  }
}

/** 終了した卓の一覧 */
export default function ClosedGames({ loaderData }: Route.ComponentProps) {
  const { page, totalPages, games } = loaderData;

  return (
    <div className="flex w-full max-w-2xl flex-col gap-8 px-4 py-6">
      <h2 className="text-xl font-bold">終了した卓</h2>
      <GameList games={games} emptyMessage="終了した卓はありません" />
      <GamePager page={page} totalPages={totalPages} />
    </div>
  );
}
