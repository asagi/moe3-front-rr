import { type BoardUnit, baseCode } from "~/lib/board";
import {
  type OrderInput,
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
 * 無効な支援・輸送（対象のユニットが、支援・輸送したとおりに動かなかったものなど）。
 * 何の働きもしていないので、地図には描かない
 */
const isInvalidSupportOrConvoy = (o: ResultOrder) =>
  (o.order_kind === "support" || o.order_kind === "convoy") &&
  o.status === "invalid";

/**
 * 地図に描く命令の矢印（締め切られた行軍と撤退の結果）。
 * 撤退フェイズで盤面から消えたユニット（解体・撤退の失敗）が行軍フェイズに出した命令も描く。
 * 無効な支援・輸送は描かない
 */
export const arrowOrdersOf = (result: SeasonResult | null): ResultOrder[] => {
  if (!result) return [];
  const main = isClosed(result.main_phase)
    ? result.main_phase.orders.filter((o) => !isInvalidSupportOrConvoy(o))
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
 * 調整フェイズで増設されたユニットの位置（調整フェイズが締め切られてから。地図で〇を付ける）
 * @param units 今の地図のユニット
 */
export const builtLocations = (
  result: SeasonResult | null,
  units: BoardUnit[],
): Set<string> => {
  const phase = result?.adjustment_phase;
  if (!phase || !isClosed(phase)) return new Set();
  const locations = new Set<string>();
  for (const o of phase.orders) {
    if (o.order_kind !== "build" || !isSuccessStatus(displayStatus(o))) continue;
    const unit = units.find(
      (u) =>
        u.power === o.power &&
        u.kind === o.unit_kind &&
        baseCode(u.location) === baseCode(o.location),
    );
    if (unit) locations.add(unit.location);
  }
  return locations;
};

/**
 * 地図に描くユニットに、結果の印（撃退したユニットの星形の枠・調整フェイズで増設されたユニットの〇・
 * 調整フェイズで解体されたユニット）を足す。
 * 印は命令の矢印と同じく、地図の左下の「矢印」ボタンで消せる（marks が false なら足さない）
 */
export const withResultMarks = <U extends BoardUnit>(
  units: U[],
  result: SeasonResult | null,
  marks: boolean,
): (U | (BoardUnit & { disbanded: true }))[] => {
  if (!marks || !result) return units;
  const dislodgers = dislodgerLocations(result, units);
  const built = builtLocations(result, units);
  return [
    ...units.map((u) => ({
      ...u,
      ...(dislodgers.has(u.location) && { dislodger: true }),
      ...(built.has(u.location) && { built: true }),
    })),
    ...disbandedInAdjustment(result).map((u) => ({ ...u, disbanded: true as const })),
  ];
};

/** 地図に描く命令（faint なら薄く描く。省略時は、失敗した命令を薄く描く） */
export type ArrowOrder = ResultOrder & { faint?: boolean };

/**
 * 確定前の命令（命令画面で編集中のもの）から、地図に描く命令を作る。
 * - 自国の命令は、成功したものと同じ濃さで描く（維持・解体は描かない）
 * - 移動の支援・輸送の対象ユニットが、そのとおりに動く命令になっていなければ（他国のユニットか、
 *   自国でも別の命令のとき）、支援・輸送が想定している動きを薄い矢印で描く。支援・輸送の線の先に、
 *   それが指す動きがあるようにするため
 * @param units 今の地図のユニット（対象ユニットの国・種類を引くため）
 */
export const draftArrowOrders = (
  orders: OrderInput[],
  units: BoardUnit[],
): ArrowOrder[] => {
  const own: ArrowOrder[] = orders.map((o) => ({
    power: o.unit_power,
    unit_kind: o.unit_kind,
    location: o.location,
    order_kind: o.order_kind,
    status: "valid",
    ...(o.dest && { dest: o.dest }),
    ...(o.target_location && { target_location: o.target_location }),
    ...(o.target_dest && { target_dest: o.target_dest }),
    ...(o.via_convoy && { via_convoy: true }),
  }));
  const assumed = new Map<string, ArrowOrder>();
  for (const o of orders) {
    if (o.order_kind !== "support" && o.order_kind !== "convoy") continue;
    if (!o.target_location || !o.target_dest) continue;
    const target = baseCode(o.target_location);
    const dest = baseCode(o.target_dest);
    const matched = orders.some(
      (t) =>
        baseCode(t.location) === target &&
        t.order_kind === "move" &&
        t.dest != null &&
        baseCode(t.dest) === dest,
    );
    if (matched) continue;
    const unit = units.find((u) => baseCode(u.location) === target);
    if (!unit) continue;
    const key = `${target}>${dest}`;
    const via = o.order_kind === "convoy";
    const prev = assumed.get(key);
    // 同じ動きを支援と輸送の両方が指していれば、海路（点線）で描く
    if (prev && (prev.via_convoy || !via)) continue;
    assumed.set(key, {
      power: unit.power,
      unit_kind: unit.kind,
      location: unit.location,
      order_kind: "move",
      status: "valid",
      dest: o.target_dest,
      ...(via && { via_convoy: true }),
      faint: true,
    });
  }
  return [...own, ...assumed.values()];
};
