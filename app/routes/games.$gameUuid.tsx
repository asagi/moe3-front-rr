import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useMatches } from "react-router";
import type { AdminViewpoints } from "~/components/admin-header/AdminHeader";
import { GameHeader } from "~/components/game-nav/GameHeader";
import { GameTabBar } from "~/components/game-nav/GameTabBar";
import { isBoardEditable } from "~/lib/board";
import {
  OPEN_CHANNEL_ID,
  chatPath,
  summarizeChannels,
  unreadCandidatesOf,
} from "~/lib/chat";
import {
  loadReadState,
  loadSeasonMessages,
  resolveChatViewer,
} from "~/lib/chat.server";
import {
  type GameDetail,
  POWERS,
  chatClosedPhaseLabel,
  gameNumberLabel,
  gameTitle,
  isIndexableGame,
  isOffGameSeason,
  isRecruiting,
  isWritableSeason,
  lastPlayedSeason,
  ownerPhaseOf,
  phaseLabel,
  seasonLabel,
} from "~/lib/game";
import { useUnreadCounts } from "~/lib/read-state";
import {
  canMaintainGame,
  gameContext,
  loadGameDetail,
  requireGame,
  resolveSeason,
} from "~/lib/game.server";
import { meContext } from "~/lib/me.server";
import { type SeasonNav, type SeasonPageKind, buildSeasonNav } from "~/lib/season-nav";
import { useStickyHeight } from "~/lib/use-sticky-height";
import type { Route } from "./+types/games.$gameUuid";

/** 卓内の各ページが handle に入れる情報 */
export interface GameRouteHandle {
  /** ページ名（「卓情報」など）。seasonal でなければ卓ヘッダに出す */
  gameTitle: string;
  /**
   * ターンの中のページ（カレンダー・チャット・命令）なら、その種類。
   * 卓ヘッダにはページ名でなく、表示しているシーズン（「開戦前夜」など）を出す。
   * 外交と命令の画面では、シーズンの切り替え（|< << < > >> >|）も出す（カレンダーには出さない）
   */
  seasonal?: SeasonPageKind;
}

/**
 * 卓の詳細を 1 回だけ取得して、レイアウトと子ルートに渡す。
 * 終了していない卓のページは、検索結果に載せないよう noindex を付ける
 */
export const middleware: Route.MiddlewareFunction[] = [
  async ({ params, context }, next) => {
    const state = context.get(meContext);
    const ok = state.kind === "ok" ? state : null;
    const game = await loadGameDetail(params.gameUuid, ok?.auth ?? null);
    context.set(gameContext, game);
    const res = await next();
    if (game == null || !isIndexableGame(game))
      res.headers.set("X-Robots-Tag", "noindex");
    return res;
  },
];

/** 卓ヘッダとタブバーの表示に使う情報 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const game = requireGame(context);
  const viewer = await resolveChatViewer(context, game);
  return {
    gameUuid: game.game_uuid,
    numberLabel: gameNumberLabel(game),
    // 検索結果に載せる卓（終了した卓）の、ページのタイトルと description の材料
    record: isIndexableGame(game)
      ? { name: gameTitle(game), finalSeason: lastPlayedSeason(game) }
      : null,
    // 開戦前夜から開ける（初期配置を見る）
    ordersEnabled: !isRecruiting(game),
    // 卓主か管理者モード中の管理者が、開戦前夜かメインフェイズのとき（盤面の編集と卓主の操作）。
    // 感想戦では、卓を閉じる時刻を変えるためにだけ開ける
    maintenanceEnabled:
      (isBoardEditable(game) || ownerPhaseOf(game) === "debrief") &&
      (await canMaintainGame(context, game)),
    // ターンの中のページで卓ヘッダに出すシーズン（?season= が不正ならページ側で 404 にする）
    season: (() => {
      try {
        return resolveSeason(request, game);
      } catch {
        return null;
      }
    })(),
    // 卓ヘッダのシーズン切り替えに使う、これまでのシーズン
    seasons: game.seasons,
    // 卓ヘッダにシーズンと並べて出す今のフェイズ名（現在のシーズンを見ているときだけ出す）
    phase: game.status === "in_progress" ? phaseLabel(game.phase_kind) : null,
    // 卓ヘッダの >| の行き先を決める（撤退・調整フェイズなら命令画面、それ以外は外交の入口）
    latestIsOrders:
      game.status === "in_progress" &&
      chatClosedPhaseLabel(game.phase_kind) != null,
    // 最新のシーズンの外交の入口。チャンネル一覧を使う人（参加者と管理者モード中の管理者）が
    // 書き込めるシーズンにいればオープンチャンネル、そうでなければログビューアー
    latestChatPath: chatPath(
      game.game_uuid,
      null,
      viewer.kind === "channels" &&
        isWritableSeason(game, game.seasons.at(-1) ?? null)
        ? OPEN_CHANNEL_ID
        : undefined,
    ),
    // タブバーのチャットに未読の印を出すための材料
    chatUnread: await loadChatUnread(request, context, game),
    // 管理者用ヘッダの視点変更で選べる国（管理者モード中だけ）
    adminViewpoints: adminViewpointsOf(context, game),
  };
}

/**
 * 管理者モード中なら、視点変更で選べる国を返す（そうでなければ null）。
 * サイトヘッダのレイアウトが useMatches で読んで、管理者用ヘッダに渡す
 */
const adminViewpointsOf = (
  context: Route.LoaderArgs["context"],
  game: GameDetail,
): AdminViewpoints | null => {
  const state = context.get(meContext);
  if (state.kind !== "ok" || !state.adminMode) return null;
  return {
    faceType: game.regulation.face_type,
    orderLogPath: `/games/${game.game_uuid}/order-log`,
    powers: POWERS.flatMap(({ code }) => {
      const player = game.players.find((p) => p.power === code);
      return player
        ? [
            {
              power: code,
              username: player.user.username,
              eliminated: player.is_eliminated,
            },
          ]
        : [];
    }),
  };
};

/**
 * タブバーの未読の印の材料（最新のシーズンの、見ている人のチャンネルの発言と、既読の位置）。
 * チャンネル一覧を使う人（参加者と管理者モード中の管理者）が、書き込めるシーズンにいるときだけ。
 * 未読の数は画面側で数える（読んだときに、ページを読み直さずに印を消すため）
 */
const loadChatUnread = async (
  request: Request,
  context: Route.LoaderArgs["context"],
  game: GameDetail,
) => {
  const season = game.seasons.at(-1) ?? null;
  if (season == null || !isWritableSeason(game, season)) return null;
  const viewer = await resolveChatViewer(context, game);
  if (viewer.kind !== "channels") return null;
  const messages = await loadSeasonMessages(context, game, season);
  const channels = summarizeChannels(
    messages,
    isOffGameSeason(season) ? null : viewer.power,
  );
  const latest = messages.at(-1)?.message_uuid ?? null;
  return {
    candidates: unreadCandidatesOf(
      messages,
      { power: viewer.power, username: viewer.username },
      channels.map((c) => c.channel.id),
    ),
    // 既読の位置（サーバーに持つ。初めて開いた卓なら、ここまでを既読として記録する）
    readState: await loadReadState(context, game, latest),
    // 既読の位置の持ち主（視点変更で変わる）
    viewer: viewer.username,
  };
};

/** 卓ヘッダのシーズン切り替えのリンク先（決め方は buildSeasonNav） */
const useSeasonNav = (
  gameUuid: string,
  kind: SeasonPageKind | null,
  season: string | null,
  seasons: string[],
  ordersEnabled: boolean,
  latestIsOrders: boolean,
  latestChatPath: string,
): SeasonNav | undefined => {
  const location = useLocation();
  if (kind == null || season == null) return undefined;
  return buildSeasonNav({
    gameUuid,
    kind,
    seasons,
    season,
    pathname: location.pathname,
    search: location.search,
    ordersEnabled,
    latestIsOrders,
    latestChatPath,
  });
};

/**
 * 最後に開いていたチャットのページ（チャンネル画面なら "/games/:uuid/chat/efg"、クエリ込み）。
 * 命令ページなどに移ってからチャットのタブで戻ったときに、同じチャンネルを開くために使う。
 * 見ているシーズンが違えば使わない（タブはそのシーズンのチャンネル一覧へ）
 */
const useLastChatPath = (gameUuid: string, season: string | null) => {
  const location = useLocation();
  const [last, setLast] = useState<{
    gameUuid: string;
    path: string;
    season: string | null;
  } | null>(null);
  useEffect(() => {
    if (!location.pathname.startsWith(`/games/${gameUuid}/chat`)) return;
    setLast({
      gameUuid,
      path: `${location.pathname}${location.search}`,
      season: new URLSearchParams(location.search).get("season"),
    });
  }, [gameUuid, location.pathname, location.search]);
  return last && last.gameUuid === gameUuid && last.season === season
    ? last.path
    : null;
};

export default function GameLayout({ loaderData }: Route.ComponentProps) {
  const matches = useMatches();
  // いちばん深いページの handle からページ名を取る
  const handle = matches
    .map((m) => m.handle as GameRouteHandle | undefined)
    .filter((h) => h != null)
    .at(-1);
  const seasonKind = handle?.seasonal ?? null;
  const seasonal = seasonKind != null;
  const title =
    (seasonal && loaderData.season ? seasonLabel(loaderData.season) : null) ??
    handle?.gameTitle ??
    "";
  const location = useLocation();
  const seasonParam = new URLSearchParams(location.search).get("season");
  const headerRef = useRef<HTMLDivElement>(null);
  useStickyHeight(headerRef, "--game-header-height");
  const seasonNav = useSeasonNav(
    loaderData.gameUuid,
    seasonKind,
    loaderData.season,
    loaderData.seasons,
    loaderData.ordersEnabled,
    loaderData.latestIsOrders,
    loaderData.latestChatPath,
  );
  const unreadCounts = useUnreadCounts(
    loaderData.gameUuid,
    loaderData.chatUnread?.viewer ?? null,
    loaderData.chatUnread?.candidates ?? null,
    loaderData.chatUnread?.readState ?? null,
  );
  const chatTo = useLastChatPath(
    loaderData.gameUuid,
    seasonal ? seasonParam : null,
  );

  return (
    // 画面下のタブバーに隠れないよう、下に余白を取る
    // （安全領域の分はアプリの枠 .app-frame が取っているので、そのぶんを引く）
    <div className="w-full pb-[calc(var(--tab-bar-height)-env(safe-area-inset-bottom))]">
      {/* 卓ヘッダはサイトヘッダのすぐ下に固定する（高さを測るまでは、管理者の帯がないときの 47px） */}
      {/* 地図の情報カード（z-index 20）より上、サイトヘッダ（30）より下 */}
      <div
        ref={headerRef}
        className="sticky top-(--site-header-height,47px) z-[25]"
      >
        <GameHeader
          numberLabel={loaderData.numberLabel}
          title={title}
          seasonNav={seasonNav}
          // 過去のシーズンにはフェイズ名を出さない
          phase={
            seasonal &&
            loaderData.season != null &&
            loaderData.season === loaderData.seasons.at(-1)
              ? loaderData.phase
              : null
          }
        />
      </div>
      <Outlet />
      <GameTabBar
        gameUuid={loaderData.gameUuid}
        ordersEnabled={loaderData.ordersEnabled}
        maintenanceEnabled={loaderData.maintenanceEnabled}
        // 過去のシーズンを見ているときは、カレンダー・チャット・命令のあいだでシーズンを引き継ぐ
        season={seasonal ? seasonParam : null}
        // ほかのタブからチャットに戻ったら、最後に開いていたチャンネルを開く。
        // 最新のシーズンで初めて開くときは外交の入口（オープンチャンネルかログビューアー）
        chatTo={chatTo ?? (seasonal && seasonParam ? null : loaderData.latestChatPath)}
        chatUnread={Object.keys(unreadCounts).length > 0}
      />
    </div>
  );
}
