import { useEffect, useState } from "react";
import { data, redirect, useFetcher } from "react-router";
import Board from "~/components/board/Board";
import {
  BoardEditPanel,
  type BoardEditValue,
} from "~/components/board-edit/BoardEditPanel";
import styles from "~/components/board-edit/BoardEdit.module.css";
import {
  DrawProposalControl,
  NextUpdateForm,
  type NextUpdatePreview,
  ProgressModeControl,
  StartForm,
  type StartPreview,
} from "~/components/game-admin/OwnerControls";
import {
  type ApiAuth,
  ApiError,
  deleteTerritory,
  deleteUnit,
  getBoard,
  putDrawProposal,
  putGameStart,
  putNextUpdateAt,
  putProgressModeConsensus,
  putTerritory,
  putUnit,
} from "~/lib/api.server";
import {
  type BoardSnapshot,
  type BoardUnit,
  SELECTABLE_PROVINCES,
  baseCode,
  boardNotEditableReason,
  findProvince,
} from "~/lib/board";
import { type GameDetail, POWERS, type PowerCode, ownerPhaseOf, seasonLabel } from "~/lib/game";
import { canMaintainGame, requireGame } from "~/lib/game.server";
import { meContext } from "~/lib/me.server";
import type { GameRouteHandle } from "./games.$gameUuid";
import { gamePageTitle } from "~/lib/site";
import type { Route } from "./+types/games.$gameUuid.maintenance";

export const handle: GameRouteHandle = { gameTitle: "卓の管理" };

export function meta({ matches }: Route.MetaArgs) {
  return [{ title: gamePageTitle(matches, "卓の管理") }];
}

/** 卓主と管理者モード中の管理者（管理人の視点）以外は開けないので、卓情報へ戻す */
const requireMaintainer = async (
  request: Request,
  params: Route.LoaderArgs["params"],
  context: Route.LoaderArgs["context"],
) => {
  const game = requireGame(context);
  if (!(await canMaintainGame(context, game))) {
    throw redirect(`/games/${params.gameUuid}`);
  }
  return game;
};

const loadBoard = async (gameUuid: string, context: Route.LoaderArgs["context"]) => {
  const state = context.get(meContext);
  return getBoard(gameUuid, state.kind === "ok" ? state.auth : null);
};

/**
 * 卓主の操作（次回更新時刻・和平終了・進行モード）。使えるのは卓主と管理者モード中の管理者（管理人の視点）。
 * 次回更新時刻は開戦前夜とメインフェイズと感想戦（卓を閉じる時刻）、和平終了と進行モードはメインフェイズだけ。
 * 視点変更中は、切り替え先が卓主なら使える（is_owner も切り替え先の値が返る）。
 * このページは canMaintainGame で絞ってあるので、ここではフェイズだけを見る
 */
const ownerControlsOf = (game: GameDetail) => {
  const phase = ownerPhaseOf(game);
  if (phase == null) return null;
  return {
    season: phase === "debrief" ? "debrief" : (game.seasons.at(-1) ?? "ready"),
    phase,
    nextUpdateAt: game.next_update_at,
    // 開戦前夜は、次回更新時刻の代わりに開始日時（開始日と更新時刻）を変える
    startAt: game.start_at,
    recruiting: game.status === "preparing",
    regulation: game.regulation,
    // 和平終了と進行モードはメインフェイズだけ
    main: phase === "main",
    drawProposal: game.draw_proposal,
    progressMode: game.regulation.progress_mode,
  };
};

/**
 * 卓の管理。卓主の操作（次回更新時刻・和平終了・進行モード）と、盤面の編集。
 * 盤面の編集は、最新フェイズのユニット配置と占領情報を地域ごとに編集する（卓主と管理者モード中の管理者）。
 * 開戦前夜とメインフェイズだけ使える
 */
export async function loader({ request, params, context }: Route.LoaderArgs) {
  const game = await requireMaintainer(request, params, context);
  const owner = ownerControlsOf(game);
  const notEditable = boardNotEditableReason(game);
  let board: BoardSnapshot | null = null;
  let loadError: string | null = null;
  try {
    board = await loadBoard(game.game_uuid, context);
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    loadError =
      e.status === 404 && e.code !== "not_found"
        ? "盤面を取得できませんでした（サーバーが盤面取得 API にまだ対応していない可能性があります）"
        : `盤面を取得できませんでした（${e.code}）`;
  }
  return { board, loadError, notEditable, owner };
}

type EditResult =
  | {
      ok: true;
      error?: undefined;
      /** 次回更新時刻の試算 */
      preview?: NextUpdatePreview;
      /** 開始日時の試算 */
      startPreview?: StartPreview;
    }
  | { ok?: false; error: string; preview?: undefined; startPreview?: undefined };

/** 編集 API のエラーごとの文言 */
const editErrorMessage = (e: ApiError) => {
  switch (e.code) {
    case "phase_conflict":
      return "フェイズが進んだため保存できませんでした。画面を読み直してから、もう一度編集してください。";
    case "forbidden":
      return `この盤面は編集できません（${e.message}）`;
    case "invalid_request":
      return `入力が正しくありません（${e.message}）`;
    default:
      return `保存に失敗しました（${e.code}）: ${e.message}`;
  }
};

/** 卓主の操作の API エラーごとの文言 */
const ownerErrorMessage = (e: ApiError) => {
  switch (e.code) {
    case "phase_conflict":
      return "フェイズが進んだため変更できませんでした。画面を読み直してください。";
    case "next_update_too_soon":
      return "今から 30 分より後を指定してください。";
    case "forbidden":
      return `変更できません（${e.message}）`;
    case "invalid_request":
      return `入力が正しくありません（${e.message}）`;
    default:
      return `変更に失敗しました（${e.code}）: ${e.message}`;
  }
};

/** 卓主の操作（intent が start / start-preview / next-update / next-update-preview / draw / progress-mode） */
const handleOwnerAction = async (game: GameDetail, auth: ApiAuth, form: FormData) => {
  const owner = ownerControlsOf(game);
  if (!owner) {
    return data<EditResult>(
      { error: "この操作は、開戦前夜・メインフェイズ・感想戦にだけ使えます。" },
      { status: 403 },
    );
  }
  const intent = form.get("intent");
  try {
    if (intent === "start" || intent === "start-preview") {
      if (owner.phase !== "ready") {
        return data<EditResult>({ error: "開始日時は開戦前夜にだけ変えられます。" }, { status: 403 });
      }
      const startDate = String(form.get("start_date") ?? "");
      const hour = Number(form.get("first_period_hour"));
      if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !Number.isInteger(hour) || hour < 0 || hour > 23) {
        return data<EditResult>({ error: "開始日時が正しくありません。" }, { status: 400 });
      }
      // 確認の枠に出すため、まず保存せずに試算する
      const dryRun = intent === "start-preview";
      const res = await putGameStart(game.game_uuid, startDate, hour, auth, { dryRun });
      if (dryRun) {
        return data<EditResult>({
          ok: true,
          startPreview: { startAt: res.start_at, followingUpdateAt: res.following_update_at },
        });
      }
    } else if (intent === "next-update" || intent === "next-update-preview") {
      const value = String(form.get("next_update_at") ?? "");
      if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) {
        return data<EditResult>({ error: "日時が正しくありません。" }, { status: 400 });
      }
      // 確認の枠に出すため、まず保存せずに試算する
      const dryRun = intent === "next-update-preview";
      const res = await putNextUpdateAt(game.game_uuid, owner.season, value, auth, { dryRun });
      if (dryRun) {
        return data<EditResult>({
          ok: true,
          preview: { nextUpdateAt: res.next_update_at, followingUpdateAt: res.following_update_at },
        });
      }
    } else if (!owner.main) {
      return data<EditResult>({ error: "この操作はメインフェイズにだけ使えます。" }, { status: 403 });
    } else if (intent === "draw") {
      await putDrawProposal(game.game_uuid, owner.season, form.get("draw_proposal") === "true", auth);
    } else if (intent === "progress-mode") {
      await putProgressModeConsensus(game.game_uuid, owner.season, auth);
    } else {
      return data<EditResult>({ error: "操作が正しくありません。" }, { status: 400 });
    }
    return data<EditResult>({ ok: true });
  } catch (e) {
    if (e instanceof ApiError) {
      return data<EditResult>({ error: ownerErrorMessage(e) }, { status: e.status });
    }
    throw e;
  }
};

const OWNER_INTENTS = [
  "start",
  "start-preview",
  "next-update",
  "next-update-preview",
  "draw",
  "progress-mode",
];

/** 卓主の操作か、1 つの地域のユニットと占領国の保存 */
export async function action({ request, params, context }: Route.ActionArgs) {
  const game = await requireMaintainer(request, params, context);
  const state = context.get(meContext);
  if (state.kind !== "ok") {
    return data<EditResult>({ error: "ログイン情報を確認できませんでした。" }, { status: 401 });
  }
  const form = await request.formData();
  if (OWNER_INTENTS.includes(String(form.get("intent")))) {
    return handleOwnerAction(game, state.auth, form);
  }

  const notEditable = boardNotEditableReason(game);
  if (notEditable) return data<EditResult>({ error: notEditable }, { status: 403 });

  const code = String(form.get("code") ?? "");
  const province = findProvince(code);
  if (!province || province.code !== code) {
    return data<EditResult>({ error: "地域が正しくありません。" }, { status: 400 });
  }
  const nextUnit = JSON.parse(String(form.get("unit") ?? "null")) as BoardUnit | null;
  const nextTerritory = (form.get("territory") || null) as PowerCode | null;
  const powerCodes = POWERS.map((p) => p.code) as string[];
  if (
    (nextUnit &&
      (!powerCodes.includes(nextUnit.power) ||
        !["a", "f"].includes(nextUnit.kind) ||
        baseCode(nextUnit.location) !== code)) ||
    (nextTerritory && !powerCodes.includes(nextTerritory))
  ) {
    return data<EditResult>({ error: "入力が正しくありません。" }, { status: 400 });
  }

  try {
    // 今の盤面と比べて、変わったところだけ API を呼ぶ
    const board = await loadBoard(game.game_uuid, context);
    const season = board.season;
    const unit = board.units.find((u) => baseCode(u.location) === code) ?? null;
    const territory = board.territories.find((t) => t.code === code)?.power ?? null;

    if (
      nextUnit &&
      (unit?.kind !== nextUnit.kind ||
        unit?.power !== nextUnit.power ||
        unit?.location !== nextUnit.location)
    ) {
      // 同じ地域のユニットは置き換えられる（古いユニットの命令は消え、新しいユニットに維持命令が付く）
      await putUnit(
        game.game_uuid,
        nextUnit.location,
        { power: nextUnit.power, kind: nextUnit.kind },
        season,
        state.auth,
      );
    } else if (!nextUnit && unit) {
      await deleteUnit(game.game_uuid, unit.location, season, state.auth);
    }

    if (province.kind !== "Water" && nextTerritory !== territory) {
      if (nextTerritory) {
        await putTerritory(game.game_uuid, code, nextTerritory, season, state.auth);
      } else {
        await deleteTerritory(game.game_uuid, code, season, state.auth);
      }
    }
    return data<EditResult>({ ok: true });
  } catch (e) {
    if (e instanceof ApiError) {
      return data<EditResult>({ error: editErrorMessage(e) }, { status: e.status });
    }
    throw e;
  }
}

export default function GameMaintenance({ loaderData }: Route.ComponentProps) {
  const { owner } = loaderData;
  return (
    <div className={styles.page}>
      {owner && <OwnerSection owner={owner} />}
      <BoardEditSection data={loaderData} showHeading={owner != null} />
    </div>
  );
}

/** 送信の状態（送信中か・失敗したときの文言） */
const useControlState = (fetcher: ReturnType<typeof useFetcher<typeof action>>) => {
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (fetcher.state === "idle") setError(fetcher.data?.error ?? null);
  }, [fetcher.state, fetcher.data]);
  return { submitting: fetcher.state !== "idle", error };
};

/** 卓主の操作（次回更新時刻・和平終了・進行モード）。操作ごとに別々に送る */
const OwnerSection = ({
  owner,
}: {
  owner: NonNullable<Route.ComponentProps["loaderData"]["owner"]>;
}) => {
  const nextUpdate = useFetcher<typeof action>();
  const preview = useFetcher<typeof action>();
  const draw = useFetcher<typeof action>();
  const progress = useFetcher<typeof action>();
  const nextUpdateState = useControlState(nextUpdate);
  const previewState = useControlState(preview);
  const drawState = useControlState(draw);
  const progressState = useControlState(progress);
  return (
    <>
      {owner.phase === "ready" ? (
        <StartForm
          current={owner.startAt}
          recruiting={owner.recruiting}
          regulation={owner.regulation}
          submitting={nextUpdateState.submitting}
          previewing={previewState.submitting}
          error={previewState.submitting ? null : (previewState.error ?? nextUpdateState.error)}
          preview={preview.state === "idle" ? (preview.data?.startPreview ?? null) : null}
          onPreview={(startDate, hour) =>
            void preview.submit(
              { intent: "start-preview", start_date: startDate, first_period_hour: String(hour) },
              { method: "post" },
            )
          }
          onSubmit={(startDate, hour) =>
            void nextUpdate.submit(
              { intent: "start", start_date: startDate, first_period_hour: String(hour) },
              { method: "post" },
            )
          }
        />
      ) : (
        <NextUpdateForm
          current={owner.nextUpdateAt}
          phase={owner.phase}
          regulation={owner.regulation}
          submitting={nextUpdateState.submitting}
          previewing={previewState.submitting}
          // 試算と保存のエラーは、あとに起きたほうを出す
          error={previewState.submitting ? null : (previewState.error ?? nextUpdateState.error)}
          preview={preview.state === "idle" ? (preview.data?.preview ?? null) : null}
          onPreview={(value) =>
            void preview.submit(
              { intent: "next-update-preview", next_update_at: value },
              { method: "post" },
            )
          }
          onSubmit={(value) =>
            void nextUpdate.submit({ intent: "next-update", next_update_at: value }, { method: "post" })
          }
        />
      )}
      {owner.main && (
        <>
          <DrawProposalControl
            current={owner.drawProposal}
            {...drawState}
            onChange={(value) =>
              void draw.submit({ intent: "draw", draw_proposal: String(value) }, { method: "post" })
            }
          />
          <ProgressModeControl
            current={owner.progressMode}
            {...progressState}
            onSwitch={() => void progress.submit({ intent: "progress-mode" }, { method: "post" })}
          />
        </>
      )}
    </>
  );
};

/** 盤面の編集 */
const BoardEditSection = ({
  data: { board, loadError, notEditable },
  showHeading,
}: {
  data: Route.ComponentProps["loaderData"];
  /** 卓主の操作と並べるときは「盤面の編集」の見出しを出す */
  showHeading: boolean;
}) => {
  const fetcher = useFetcher<typeof action>();
  const [selected, setSelected] = useState<string | null>(null);

  // 保存に失敗したときのエラーは、別の地域を選んだら消す
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (fetcher.state === "idle") setError(fetcher.data?.error ?? null);
  }, [fetcher.state, fetcher.data]);
  useEffect(() => setError(null), [selected]);

  const heading = showHeading && <h3 className={styles.sectionTitle}>盤面の編集</h3>;
  if (!board) {
    return (
      <>
        {heading}
        <p className={styles.notice} role="alert">
          {loadError}
        </p>
      </>
    );
  }

  const editable = notEditable == null;
  const province = selected ? findProvince(selected) : null;
  const unit = selected
    ? (board.units.find((u) => baseCode(u.location) === selected) ?? null)
    : null;
  const territory = selected
    ? (board.territories.find((t) => t.code === selected)?.power ?? null)
    : null;

  const save = (value: BoardEditValue) => {
    if (!selected) return;
    void fetcher.submit(
      {
        code: selected,
        unit: JSON.stringify(value.unit),
        territory: value.territory ?? "",
      },
      { method: "post" },
    );
  };

  return (
    <>
      {heading}
      {editable ? (
        <p className={styles.lead}>
          {seasonLabel(board.season)}の盤面です。地図の地域を押すと、ユニットと占領を編集できます。
          保存するとシステムメッセージで全員に知らされます。
        </p>
      ) : (
        <p className={styles.notice}>{notEditable}</p>
      )}

      <Board
        boardData={{ units: board.units, territories: board.territories }}
        onProvinceSelect={editable ? setSelected : undefined}
        selectedCode={selected}
      />

      {editable && (
        // 地図で押しにくい小さな地域のため、一覧からも選べるようにする
        <label className={styles.picker}>
          地域
          <select value={selected ?? ""} onChange={(e) => setSelected(e.target.value || null)}>
            <option value="">選んでください</option>
            {[...SELECTABLE_PROVINCES]
              .sort((a, b) => a.jname.localeCompare(b.jname, "ja"))
              .map((p) => (
                <option key={p.code} value={p.code}>
                  {p.jname}
                </option>
              ))}
          </select>
        </label>
      )}

      {editable && province && (
        <BoardEditPanel
          province={province}
          unit={unit}
          territory={territory}
          submitting={fetcher.state !== "idle"}
          error={error}
          onSave={save}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
};
