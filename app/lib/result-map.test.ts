import { describe, expect, it } from "vitest";
import type { ResultOrder, SeasonResult } from "~/lib/orders";
import { arrowOrdersOf } from "~/lib/result-map";

const order = (o: Partial<ResultOrder> & Pick<ResultOrder, "power" | "location" | "order_kind">): ResultOrder => ({
  unit_kind: "a",
  status: "success",
  ...o,
});

// 1901 年春：ドイツがムンヘンからブルゴーニュへ（ルールの支援つき）攻め、フランスのブルゴーニュの陸軍を撃退。
// フランスのブルゴーニュの陸軍はマルセイユの支援をしていた
const main: ResultOrder[] = [
  order({ power: "g", location: "mun", order_kind: "move", dest: "bur" }),
  order({ power: "g", location: "ruh", order_kind: "support", target_location: "mun", target_dest: "bur" }),
  order({ power: "f", location: "bur", order_kind: "support", status: "dislodged", target_location: "mar" }),
  order({ power: "f", location: "mar", order_kind: "hold" }),
  order({ power: "e", location: "lon", unit_kind: "f", order_kind: "move", dest: "nth" }),
];

const season = (
  retreat: SeasonResult["retreat_phase"],
  adjustment: SeasonResult["adjustment_phase"] = null,
): SeasonResult => ({
  main_phase: { status: "closed", orders: main },
  retreat_phase: retreat,
  adjustment_phase: adjustment,
});

describe("arrowOrdersOf", () => {
  it("撤退フェイズ中は、敗退したユニットの行軍の命令も描く", () => {
    const orders = arrowOrdersOf(season({ status: "open", orders: [] }));
    expect(orders).toHaveLength(main.length);
  });

  it("撤退フェイズで解体されたユニットの、行軍の命令の線は消す", () => {
    const disband = order({ power: "f", location: "bur", order_kind: "disband", status: "unresolved" });
    const orders = arrowOrdersOf(season({ status: "closed", orders: [disband] }));
    expect(orders.some((o) => o.location === "bur" && o.order_kind === "support")).toBe(false);
    // 撤退フェイズの命令は描く（解体は OrderArrows が描かない）
    expect(orders).toContain(disband);
    expect(orders).toHaveLength(main.length);
  });

  it("撤退に失敗したユニットの、行軍の命令の線も消す", () => {
    const retreat = order({ power: "f", location: "bur", order_kind: "retreat", dest: "pic", status: "failure" });
    const orders = arrowOrdersOf(season({ status: "closed", orders: [retreat] }));
    expect(orders.some((o) => o.location === "bur" && o.order_kind === "support")).toBe(false);
    expect(orders).toContain(retreat);
  });

  it("撤退に成功したユニットの、行軍の命令の線は残す", () => {
    const retreat = order({ power: "f", location: "bur", order_kind: "retreat", dest: "pic" });
    const orders = arrowOrdersOf(season({ status: "closed", orders: [retreat] }));
    expect(orders.some((o) => o.location === "bur" && o.order_kind === "support")).toBe(true);
    expect(orders).toContain(retreat);
  });

  it("行軍フェイズが締め切られていなければ何も描かない", () => {
    expect(
      arrowOrdersOf({ main_phase: { status: "open", orders: [] }, retreat_phase: null, adjustment_phase: null }),
    ).toEqual([]);
  });
});
