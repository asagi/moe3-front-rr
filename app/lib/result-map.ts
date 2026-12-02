import { type BoardUnit, baseCode } from "~/lib/board";
import {
  type ResultOrder,
  type SeasonResult,
  displayStatus,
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

/**
 * 行軍フェイズで敵ユニットを撃退して移動し、今その地域（戦闘のあった地域）にいるユニットの位置。
 * 撤退フェイズが締め切られてから出す（撤退フェイズ中は、攻めてきたユニットを移動前の位置に描き、
 * 戦闘のあった地域には敗退したユニットの × が出ているため）
 * @param units 今の地図のユニット
 */
export const dislodgerLocations = (
  result: SeasonResult | null,
  units: BoardUnit[],
): Set<string> => {
  if (!result?.retreat_phase || !isClosed(result.retreat_phase)) return new Set();
  // 撃退のあった地域（撤退フェイズの命令は、敗退したユニットごとに 1 件ある）
  const battles = new Set(
    result.retreat_phase.orders.map((o) => baseCode(o.location)),
  );
  const locations = new Set<string>();
  for (const o of result.main_phase.orders) {
    if (o.order_kind !== "move" || !isSuccessStatus(o.status) || !o.dest)
      continue;
    const dest = baseCode(o.dest);
    if (!battles.has(dest)) continue;
    // 調整フェイズで解体されていれば、もう地図にいない
    const unit = units.find(
      (u) =>
        u.power === o.power &&
        u.kind === o.unit_kind &&
        baseCode(u.location) === dest,
    );
    if (unit) locations.add(unit.location);
  }
  return locations;
};

/** 調整フェイズで解体されたユニット（調整フェイズが締め切られてから。地図に半透明で出す） */
export const disbandedInAdjustment = (result: SeasonResult | null): BoardUnit[] => {
  const phase = result?.adjustment_phase;
  if (!phase || !isClosed(phase)) return [];
  return phase.orders
    .filter(
      (o) => o.order_kind === "disband" && isSuccessStatus(displayStatus(o)),
    )
    .map((o) => ({ power: o.power, kind: o.unit_kind, location: o.location }));
};

/**
 * 地図に描くユニットに、結果の印（撃退したユニットの星形の枠・調整フェイズで解体されたユニット）を足す。
 * 印は命令の矢印と同じく、地図の左下の「矢印」ボタンで消せる（marks が false なら足さない）
 */
export const withResultMarks = <U extends BoardUnit>(
  units: U[],
  result: SeasonResult | null,
  marks: boolean,
): (U | (BoardUnit & { disbanded: true }))[] => {
  if (!marks || !result) return units;
  const dislodgers = dislodgerLocations(result, units);
  return [
    ...units.map((u) => (dislodgers.has(u.location) ? { ...u, dislodger: true } : u)),
    ...disbandedInAdjustment(result).map((u) => ({ ...u, disbanded: true as const })),
  ];
};
