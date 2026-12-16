import { type ReactNode, useMemo, useState } from "react";
import type { BoardTerritory, BoardUnit } from "~/lib/board";
import type { SeasonResult } from "~/lib/orders";
import { type ArrowOrder, arrowOrdersOf, withResultMarks } from "~/lib/result-map";
import { BoardWithInfo } from "./BoardWithInfo";
import { OrderArrowsOverlay } from "./OrderArrows";

export interface SeasonResultMapProps {
  /** 地図に描くユニット（撤退フェイズの敗退の情報つき） */
  units: (BoardUnit & { dislodged?: boolean })[];
  territories: BoardTerritory[];
  /** そのシーズンの結果（開戦前夜・感想戦などで結果がなければ null。矢印も印も出さない） */
  result: SeasonResult | null;
  /**
   * 盤面の編集で足されたユニットの位置（チャット画面で、今のメインフェイズを見ているとき）。
   * 調整フェイズの増設と同じ〇を付け、結果の印と一緒に「矢印」ボタンで消せる
   */
  addedLocations?: string[];
  /**
   * 命令画面で編集中の命令の矢印（確定前。結果の矢印に重ねて描き、「矢印」ボタンで一緒に消せる）
   */
  draftOrders?: ArrowOrder[];
  /** 地域の情報カードに並べる操作（命令画面の「命令を変更」など） */
  renderActions?: (code: string, close: () => void) => ReactNode;
}

/**
 * シーズンの結果の地図（命令画面とチャット画面の地図）。
 * 締め切られた行軍・撤退の命令の矢印と、結果の印（撃退したユニットの星形の枠・
 * 調整フェイズで増設・解体されたユニット）を重ねる。どちらも地図の左下の「矢印」ボタンで消せる
 */
export const SeasonResultMap = ({
  units,
  territories,
  result,
  addedLocations,
  draftOrders,
  renderActions,
}: SeasonResultMapProps) => {
  const [visible, setVisible] = useState(true);
  const arrowOrders = useMemo(
    () => [...arrowOrdersOf(result), ...(draftOrders ?? [])],
    [result, draftOrders],
  );
  const mapUnits = useMemo(() => {
    const marked = withResultMarks(units, result, visible);
    if (!visible || !addedLocations?.length) return marked;
    return marked.map((u) =>
      !("disbanded" in u) && addedLocations.includes(u.location)
        ? { ...u, built: true }
        : u,
    );
  }, [units, result, visible, addedLocations]);
  return (
    <BoardWithInfo
      boardData={{ units: mapUnits, territories }}
      renderActions={renderActions}
      overlay={
        <OrderArrowsOverlay
          orders={arrowOrders}
          visible={visible}
          onVisibleChange={setVisible}
        />
      }
    />
  );
};
