import type { ReactNode } from "react";
import { GameList } from "~/components/game-list/GameList";
import { GamePager, parsePage } from "~/components/game-list/GamePager";
import { listGames } from "~/lib/api.server";
import { meContext } from "~/lib/me.server";
import { shareCardMeta } from "~/lib/site";
import type { Route } from "./+types/games";

const DESCRIPTION = "Diplomacy MOE で参加者を募集中の卓と、進行中の卓の一覧";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "稼働中の卓 | Diplomacy MOE" },
    { name: "description", content: DESCRIPTION },
    // X・Discord などにリンクを貼ったときのカード
    ...shareCardMeta({
      title: "稼働中の卓 | Diplomacy MOE",
      description: DESCRIPTION,
      path: "/games",
    }),
  ];
}

/** 1 ページの件数 */
const PER_PAGE = 20;

/** 稼働中（感想戦・終了・中止以外）の卓を取得する。ゲストも見られる */
export async function loader({ request, context }: Route.LoaderArgs) {
  const page = parsePage(new URL(request.url).searchParams.get("page"));
  const state = context.get(meContext);
  // ログインしていれば付ける（is_owner が入る）。ゲストは認証なしで取る
  const auth = state.kind === "ok" ? state.auth : null;

  try {
    // 並び順は API に任せる（番号のない募集中の卓が先に作成日時の新しい順、成立した卓は卓番号の降順）
    const res = await listGames(
      { status: "active", page, per_page: PER_PAGE },
      auth,
    );
    return {
      page,
      totalPages: Math.max(1, Math.ceil(res.total / PER_PAGE)),
      recruiting: res.games.filter((g) => g.status === "preparing"),
      running: res.games.filter((g) => g.status !== "preparing"),
    };
  } catch (e) {
    console.error("卓一覧の取得に失敗しました", e);
    return { page, totalPages: 1, recruiting: null, running: null };
  }
}

/** 稼働中の卓一覧 */
export default function Games({ loaderData }: Route.ComponentProps) {
  const { page, totalPages, recruiting, running } = loaderData;

  return (
    <div className="flex w-full max-w-2xl flex-col gap-8 px-4 py-6">
      <h2 className="text-xl font-bold">稼働中の卓</h2>

      <Section title="募集中">
        <GameList games={recruiting} emptyMessage="募集中の卓はありません" />
      </Section>

      <Section title="進行中">
        <GameList games={running} emptyMessage="進行中の卓はありません" />
      </Section>

      <GamePager page={page} totalPages={totalPages} />
    </div>
  );
}

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-3">
    <div className="flex min-h-9 items-center border-b border-gray-300 pb-1">
      <h3 className="text-base font-bold">{title}</h3>
    </div>
    {children}
  </section>
);
