import { useEffect, useMemo, useState } from "react";
import {
  type ShouldRevalidateFunctionArgs,
  redirect,
  useNavigate,
  useRevalidator,
  useSearchParams,
} from "react-router";
import { ChannelList } from "~/components/chat/ChannelList";
import { NewChannelForm } from "~/components/chat/NewChannelForm";
import styles from "~/components/chat/Chat.module.css";
import { ChatLogList } from "~/components/chat/ChatLogList";
import {
  BoardPanelButton,
  ChatBoardPanel,
  useBoardPanelOpen,
} from "~/components/chat/ChatBoardPanel";
import { ChatLogToolbar } from "~/components/chat/ChatLogToolbar";
import {
  type LogCategory,
  OPEN_CHANNEL_ID,
  POV_NONE,
  appendMessage,
  boardPanelOf,
  assignedPowersOf,
  chatPath,
  filterCategoriesFor,
  filterLog,
  groupChannelId,
  NO_POWER_FILTER,
  POWER_FILTER_PARAMS,
  isPowerFiltering,
  parseHidden,
  parsePowerFilter,
  parsePov,
  powerFilterParams,
  serializeHidden,
  summarizeChannels,
  unreadCandidatesOf,
  withAssignedPowers,
} from "~/lib/chat";
import {
  loadReadState,
  loadSeasonMessages,
  resolveChatViewer,
  streamConnectionKey,
} from "~/lib/chat.server";
import {
  POWERS,
  chatClosedPhaseLabel,
  isLiveSeason,
  isOffGameSeason,
  isWritableSeason,
} from "~/lib/game";
import { requireGame, resolveSeason } from "~/lib/game.server";
import { meContext } from "~/lib/me.server";
import { reloadReadState, useUnreadCounts } from "~/lib/read-state";
import { useMessageStream } from "~/lib/use-message-stream";
import type { GameRouteHandle } from "./games.$gameUuid";
import { gamePageMeta } from "~/lib/site";
import type { Route } from "./+types/games.$gameUuid.chat._index";

export const handle: GameRouteHandle = {
  gameTitle: "チャット",
  seasonal: "chat",
};

export function meta({ loaderData, matches }: Route.MetaArgs) {
  const title =
    loaderData?.layout === "viewer" ? "チャットログ" : "チャンネル一覧";
  return gamePageMeta(matches, "chat", title);
}

/** ログビューアーの視点（?pov=）とフィルタ（?hide= と国の絞り込み）。画面の中だけで使い、loader には関係ない */
const VIEWER_PARAMS = ["pov", "hide", ...POWER_FILTER_PARAMS];

/** 視点とフィルタを変えただけなら、データを取り直さない */
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  formMethod,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (formMethod == null && currentUrl.pathname === nextUrl.pathname) {
    const strip = (url: URL) => {
      const params = new URLSearchParams(url.search);
      for (const key of VIEWER_PARAMS) params.delete(key);
      params.sort();
      return params.toString();
    };
    if (
      currentUrl.search !== nextUrl.search &&
      strip(currentUrl) === strip(nextUrl)
    ) {
      return false;
    }
  }
  return defaultShouldRevalidate;
}

/** 管理人の視点（管理者モード中で視点変更も第三者表示もなし）で、発言をすべて受け取っているか */
const adminViewAll = (context: Route.LoaderArgs["context"]) => {
  const state = context.get(meContext);
  return state.kind === "ok" && !!state.auth.adminViewAll;
};

/**
 * 参加者と管理者モード中の管理者にはチャンネル一覧を（参加者でない管理者はオープンチャンネルだけ）、
 * それ以外（第三者・終了した卓）と、書き込めないシーズン（終わったシーズン・撤退フェイズ・調整フェイズ）には、
 * 誰にでもログビューアーを出す。
 * 権限が変わると再取得でここが走り直すので、表示も自然に切り替わる
 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const game = requireGame(context);
  const viewer = await resolveChatViewer(context, game);
  const season = resolveSeason(request, game);
  const messages = season
    ? await loadSeasonMessages(context, game, season)
    : [];
  const base = {
    gameUuid: game.game_uuid,
    faceType: game.regulation.face_type,
    season,
  };
  // 終わったシーズンは更新されないので、SSE は現在のシーズンを見ているときだけつなぐ
  const live = isLiveSeason(game, season);

  // 書き込めないシーズンは、参加者もログビューアーで見る
  if (viewer.kind === "viewer" || !isWritableSeason(game, season)) {
    return {
      ...base,
      layout: "viewer" as const,
      messages,
      // 最初に選んでおく視点。終了していない卓（感想戦中も含む）の参加者は担当国（視点変更中は切り替え先）、
      // それ以外（第三者・終了した卓）は指定なし（第三者として見る）
      defaultPov: viewer.kind === "channels" ? viewer.power : null,
      // SSE で届いた発言も、担当国の割り当て後なら担当国の発言として出す
      assignedPowers: assignedPowersOf(game.players),
      // チャンネル一覧で見られる人か（シーズンが進んだらオープンチャンネルに移す）
      canUseChannels: viewer.kind === "channels",
      // 撤退・調整フェイズで書き込めないときの、フェイズの名前
      closedPhase: live ? chatClosedPhaseLabel(game.phase_kind) : null,
      // 開戦前夜と感想戦には国ごとの密談がないので、視点変更は使えない
      povEnabled: !isOffGameSeason(season),
      // 進行中の卓の独り言は本人にしか見えない（ほかの人にはサーバーが返さない）ので、
      // 第三者にはフィルタにも出さない
      // 管理人の視点（管理者モード中で視点変更なし）なら、サーバーが独り言もすべて返す
      personalVisible:
        game.status !== "in_progress" ||
        (viewer.kind === "channels" && viewer.power != null) ||
        adminViewAll(context),
      // 開戦前夜と感想戦はオープンチャンネルだけなので、フィルタも全体向けの発言だけにする
      openOnly: isOffGameSeason(season),
      // 視点・フィルタのバーの地図ボタンで出す地図（見ているシーズンの直前のシーズンの結果）
      boardPanel: season
        ? boardPanelOf(game.seasons, season, game.phase_kind)
        : null,
      live,
      streamAfter: messages.at(-1)?.message_uuid ?? null,
      streamKey:
        viewer.kind === "channels" ? streamConnectionKey(viewer) : "viewer",
    };
  }
  const seasonParam = new URL(request.url).searchParams.get("season");
  // 開戦前夜と感想戦はオープンチャンネルだけなので、一覧を出さずにオープンチャンネルを開く
  // （参加者でない管理者モード中の管理者も同じ）
  if (isOffGameSeason(season)) {
    throw redirect(chatPath(game.game_uuid, seasonParam, OPEN_CHANNEL_ID));
  }
  // 参加者の担当国（チャンネル名から自国を省く）
  const myPower = viewer.power;
  const channels = summarizeChannels(
    messages,
    isOffGameSeason(season) ? null : myPower,
  );
  return {
    ...base,
    layout: "channels" as const,
    // URL で指定されたシーズン（チャンネル画面へのリンクに引き継ぐ）
    seasonParam,
    myPower,
    // 開戦前夜と感想戦はオープンチャンネルだけ（独り言も出さない）
    channels,
    // 未読の数を数える材料（数えるのは画面側。読んだときに、ページを読み直さずに数を減らすため）
    unreadCandidates: unreadCandidatesOf(
      messages,
      { power: myPower, username: viewer.username },
      channels.map((c) => c.channel.id),
    ),
    // 既読の位置（サーバーに持つ。初めて開いた卓なら、ここまでを既読として記録する）
    readState: await loadReadState(
      context,
      game,
      messages.at(-1)?.message_uuid ?? null,
    ),
    // 既読の位置の持ち主（視点変更で変わる）
    readViewer: viewer.username,
    // グループチャンネルを作れるときのメンバーの候補（作れなければ null）。
    // 進行中の卓の担当国のある参加者だけ。開戦前夜と感想戦はオープンチャンネルだけ、
    // 滅亡した国と管理人発言（管理者モード中）はグループチャンネルに書けないので作れない
    newChannelCandidates:
      game.status === "in_progress" &&
      !isOffGameSeason(season) &&
      myPower != null &&
      !viewer.eliminated &&
      !viewer.canPostAsAdmin
        ? // 国の並び順にする
          POWERS.map((p) => p.code).filter((code) =>
            game.players.some(
              (p) => p.power === code && code !== myPower && !p.is_eliminated,
            ),
          )
        : null,
    live,
    streamKey: streamConnectionKey(viewer),
  };
}

export default function GameChat({ loaderData }: Route.ComponentProps) {
  return loaderData.layout === "viewer" ? (
    <ChatLogViewer data={loaderData} />
  ) : (
    <ChannelIndex data={loaderData} />
  );
}

type LoaderData = Route.ComponentProps["loaderData"];

/** 参加者向けのチャンネル一覧 */
const ChannelIndex = ({
  data,
}: {
  data: Extract<LoaderData, { layout: "channels" }>;
}) => {
  const {
    gameUuid,
    faceType,
    season,
    seasonParam,
    myPower,
    channels,
    streamKey,
    live,
  } = data;
  const revalidator = useRevalidator();
  const navigate = useNavigate();
  // チャンネルごとの未読の数（現在のシーズンだけ）
  const unreadCounts = useUnreadCounts(
    gameUuid,
    data.readViewer,
    live ? data.unreadCandidates : null,
    data.readState,
  );

  // 新しい発言が届いたら、一覧（最後の発言など）を読み直す
  const refresh = () => {
    if (revalidator.state === "idle") void revalidator.revalidate();
  };
  useMessageStream(
    gameUuid,
    { connectionKey: streamKey, season, enabled: live },
    {
      onMessage: refresh,
      // ほかの端末で読んだら、既読の位置を読み直す
      onReadState: () => void reloadReadState(gameUuid, data.readViewer),
      // シーズンが進んだら、最新シーズンのオープンチャンネルに移る
      onSeason: () => void navigate(chatPath(gameUuid, null, OPEN_CHANNEL_ID)),
      // 撤退・調整フェイズになったら書き込めないので、命令画面に移る（そのフェイズですることの画面）
      onPhase: (phase) => {
        if (chatClosedPhaseLabel(phase))
          void navigate(`/games/${gameUuid}/orders`);
      },
    },
  );

  return (
    <>
      {/* ログビューアーの視点・フィルタのバーと同じく、卓ヘッダのすぐ下に固定する */}
      <div className={styles.subHeader}>
        <div className={styles.subHeaderInner}>
          <h3>チャンネル一覧</h3>
        </div>
      </div>
      <div className={styles.page}>
        <ChannelList
          channels={channels}
          unreadCounts={unreadCounts}
          faceType={faceType}
          myPower={myPower}
          channelHref={(id) => chatPath(gameUuid, seasonParam, id)}
        />
        {data.newChannelCandidates && myPower && (
          <NewChannelForm
            faceType={faceType}
            candidates={data.newChannelCandidates}
            // チャンネル ID は顔ぶれで決まるので、そのチャンネル画面を開くだけでよい
            // （最初の発言でチャンネルが始まる。同じ顔ぶれのチャンネルがあればそれが開く）
            onCreate={(members) =>
              void navigate(
                chatPath(
                  gameUuid,
                  seasonParam,
                  groupChannelId([myPower, ...members]),
                ),
              )
            }
          />
        )}
      </div>
    </>
  );
};

/**
 * 第三者用ログビューアー。
 * 視点とフィルタは URL（?pov=g&hide=system,personal）で持ち、リロードやリンクの共有でも保つ
 */
const ChatLogViewer = ({
  data,
}: {
  data: Extract<LoaderData, { layout: "viewer" }>;
}) => {
  const { gameUuid, faceType, season, live, povEnabled, personalVisible } =
    data;
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [searchParams, setSearchParams] = useSearchParams();
  const [boardOpen, toggleBoard] = useBoardPanelOpen();

  // SSE で届いたメッセージを足していく。読み直したら loader の結果に戻す
  const [messages, setMessages] = useState(data.messages);
  useEffect(() => setMessages(data.messages), [data.messages]);
  useMessageStream(
    gameUuid,
    {
      after: data.streamAfter,
      connectionKey: data.streamKey,
      season,
      enabled: live,
    },
    {
      onMessage: (m) => {
        if (m.turn !== season) return;
        setMessages((list) =>
          withAssignedPowers(appendMessage(list, m), data.assignedPowers),
        );
        // 担当国が割り当てられたら、担当国を読み直す（以降の発言を国の発言にする）
        if (m.notice?.type === "ready") void revalidator.revalidate();
      },
      // シーズンが進んだら、チャンネルを使える人は最新シーズンのオープンチャンネルに、
      // 第三者は最新シーズンのログビューアーに移る（視点とフィルタは保つ）
      onSeason: () => {
        if (data.canUseChannels) {
          void navigate(chatPath(gameUuid, null, OPEN_CHANNEL_ID));
          return;
        }
        const params = new URLSearchParams(searchParams);
        params.delete("season");
        const query = params.toString();
        void navigate(`${chatPath(gameUuid, null)}${query ? `?${query}` : ""}`);
      },
    },
  );

  // URL に視点がなければデフォルトの視点（参加者は担当国）。?pov=none なら指定なし
  const povParam = searchParams.get("pov");
  const pov = !povEnabled
    ? null
    : povParam == null
      ? data.defaultPov
      : parsePov(povParam);
  const hiddenParam = searchParams.get("hide");
  const hidden = useMemo(() => parseHidden(hiddenParam), [hiddenParam]);
  // 国ごとの表示（開戦前夜と感想戦は国で発言しないので使わない）
  const powersFilterEnabled = !data.openOnly;
  const powerFilterKey = POWER_FILTER_PARAMS.map((k) =>
    searchParams.get(k),
  ).join("|");
  const powerFilter = useMemo(
    () =>
      powersFilterEnabled ? parsePowerFilter(searchParams) : NO_POWER_FILTER,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 国の絞り込みのクエリが変わったときだけ読み直す
    [powersFilterEnabled, powerFilterKey],
  );
  // 視点を選んでいれば、密談をその国の「自国の密談」と「他国間の密談」に分ける
  const categories: LogCategory[] = filterCategoriesFor(
    data.openOnly
      ? ["system", "open"]
      : personalVisible
        ? ["system", "open", "private", "personal"]
        : ["system", "open", "private"],
    pov,
  );

  const updateParams = (values: Record<string, string | null>) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(values)) {
          if (value == null) next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  const updateParam = (key: string, value: string | null) =>
    updateParams({ [key]: value });

  const visible = filterLog(messages, {
    pov,
    self: pov,
    hidden,
    powerFilter,
  });
  const narrowed =
    pov != null ||
    categories.some((c) => hidden.has(c)) ||
    isPowerFiltering(powerFilter);

  return (
    <>
      <ChatLogToolbar
        faceType={faceType}
        pov={pov}
        povEnabled={povEnabled}
        hidden={hidden}
        categories={categories}
        // デフォルトの視点は URL に入れない。デフォルトの視点がある人が指定なしを選んだら ?pov=none にする
        onPovChange={(p) =>
          updateParam("pov", p === data.defaultPov ? null : (p ?? POV_NONE))
        }
        onHiddenChange={(h) => updateParam("hide", serializeHidden(h))}
        powerFilter={powerFilter}
        onPowerFilterChange={
          powersFilterEnabled
            ? (f) => updateParams(powerFilterParams(f))
            : undefined
        }
        actions={
          data.boardPanel && (
            <BoardPanelButton open={boardOpen} onClick={toggleBoard} />
          )
        }
      >
        {/* 地図を見ながらログを読めるよう、視点・フィルタのバーと一緒に固定する */}
        {data.boardPanel && (
          <ChatBoardPanel
            gameUuid={gameUuid}
            season={data.boardPanel.season}
            label={data.boardPanel.label}
            current={data.boardPanel.current}
            cacheable={data.boardPanel.cacheable}
            open={boardOpen}
            onClose={toggleBoard}
          />
        )}
      </ChatLogToolbar>
      <div
        className={`${styles.page} ${data.closedPhase ? styles.withPhaseDock : ""}`}
      >
        <ChatLogList
          messages={visible}
          faceType={faceType}
          pov={pov}
          emptyText={
            narrowed && messages.length > 0
              ? "視点・フィルタの条件に合う発言はありません"
              : undefined
          }
        />
        {data.closedPhase && (
          // 書き込めない理由は、チャンネル画面の入力フォームと同じ位置（画面下）に出す
          <div className={styles.composerDock}>
            <div className={styles.composer}>
              <p className={styles.phaseNotice} role="status">
                {data.closedPhase}のあいだは、チャットに書き込めません
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
