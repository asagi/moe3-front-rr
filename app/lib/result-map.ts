import { baseCode } from "~/lib/board";
import {
  type ResultOrder,
  type SeasonResult,
  isSuccessStatus,
} from "~/lib/orders";

// シーズンの結果（GET /result）から、地図に重ねるもの（命令の矢印・印）を決める。
// 命令画面の地図と、チャット画面の地図で使う。
//
// 撤退・調整フェイズがスキップされても、サーバーには締め切り済みのフェイズとして残り、
// 結果にも closed で返る（命令は空か、無政府の国の自動解体だけ）。
// retreat_phase が null になるのは、行軍フェイズがまだ締め切られていないときだけ

const isClosed = (phase: SeasonResult["retreat_phase"]) =>
  phase?.status === "closed";

/**
 * 撤退フェイズで盤面から消えたユニットがいた地域（ベースのコード）。
 * 撤退フェイズの命令は敗退したユニットごとに 1 件あり、解体したか、撤退に失敗したものが消える
 */
export const removedInRetreat = (result: SeasonResult): Set<string> => {
  if (!result.retreat_phase || !isClosed(result.retreat_phase)) return new Set();
  return new Set(
    result.retreat_phase.orders
      .filter(
        (o) =>
          o.order_kind === "disband" ||
          (o.order_kind === "retreat" && !isSuccessStatus(o.status)),
      )
      .map((o) => baseCode(o.location)),
  );
};

/**
 * 地図に描く命令の矢印（締め切られた行軍と撤退の結果）。
 * 撤退フェイズで盤面から消えたユニットが行軍フェイズに出した命令は、どこから出た線か
 * 分からなくなるので描かない（撤退に成功したユニットは、撤退の矢印が同じ位置から出るので残す）
 */
export const arrowOrdersOf = (result: SeasonResult | null): ResultOrder[] => {
  if (!result) return [];
  const removed = removedInRetreat(result);
  const main = isClosed(result.main_phase)
    ? result.main_phase.orders.filter((o) => !removed.has(baseCode(o.location)))
    : [];
  const retreat =
    result.retreat_phase && isClosed(result.retreat_phase)
      ? result.retreat_phase.orders
      : [];
  return [...main, ...retreat];
};
