import { type ReactNode, useMemo, useState } from "react";
import type { BoardTerritory, BoardUnit } from "~/lib/board";
import type { SeasonResult } from "~/lib/orders";
import { arrowOrdersOf, withResultMarks } from "~/lib/result-map";
import { BoardWithInfo } from "./BoardWithInfo";
import { OrderArrowsOverlay } from "./OrderArrows";

export interface SeasonResultMapProps {
  /** 地図に描くユニット（撤退フェイズの敗退の情報つき） */
  units: (BoardUnit & { dislodged?: boolean })[];
  territories: BoardTerritory[];
  /** そのシーズンの結果（開戦前夜・感想戦などで結果がなければ null。矢印も印も出さない） */
  result: SeasonResult | null;
  /** 地域の情報カードに並べる操作（命令画面の「命令を変更」など） */
  renderActions?: (code: string, close: () => void) => ReactNode;
}

/**
 * シーズンの結果の地図（命令画面とチャット画面の地図）。
 * 締め切られた行軍・撤退の命令の矢印と、結果の印（撃退したユニットの星形の枠・
 * 調整フェイズで解体されたユニット）を重ねる。どちらも地図の左下の「矢印」ボタンで消せる
 */
export const SeasonResultMap = ({
  units,
  territories,
  result,
  renderActions,
}: SeasonResultMapProps) => {
  const [visible, setVisible] = useState(true);
  const arrowOrders = useMemo(() => arrowOrdersOf(result), [result]);
  const mapUnits = useMemo(
    () => withResultMarks(units, result, visible),
    [units, result, visible],
  );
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
