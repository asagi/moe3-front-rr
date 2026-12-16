import { describe, expect, it } from "vitest";
import type { BoardUnit } from "~/lib/board";
import type { OrderInput, ResultOrder, SeasonResult } from "~/lib/orders";
import {
  arrowOrdersOf,
  builtLocations,
  disbandedInAdjustment,
  dislodgerLocations,
  draftArrowOrders,
} from "~/lib/result-map";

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

  it("撤退フェイズで解体されたユニットの、行軍の命令の線も描く", () => {
    const disband = order({ power: "f", location: "bur", order_kind: "disband", status: "unresolved" });
    const orders = arrowOrdersOf(season({ status: "closed", orders: [disband] }));
    expect(orders.some((o) => o.location === "bur" && o.order_kind === "support")).toBe(true);
    // 撤退フェイズの命令も描く（解体は OrderArrows が描かない）
    expect(orders).toContain(disband);
    expect(orders).toHaveLength(main.length + 1);
  });

  it("撤退に失敗したユニットの、行軍の命令の線も描く", () => {
    const retreat = order({ power: "f", location: "bur", order_kind: "retreat", dest: "pic", status: "failure" });
    const orders = arrowOrdersOf(season({ status: "closed", orders: [retreat] }));
    expect(orders.some((o) => o.location === "bur" && o.order_kind === "support")).toBe(true);
    expect(orders).toContain(retreat);
  });

  it("無効な支援・輸送は描かない（ほかの結果の支援・輸送は描く）", () => {
    const extra: ResultOrder[] = [
      order({ power: "i", location: "ven", order_kind: "support", status: "invalid", target_location: "rom", target_dest: "apu" }),
      order({ power: "t", location: "bla", unit_kind: "f", order_kind: "convoy", status: "invalid", target_location: "sev", target_dest: "ank" }),
      order({ power: "a", location: "tyr", order_kind: "support", status: "cut", target_location: "vie" }),
    ];
    const orders = arrowOrdersOf({
      main_phase: { status: "closed", orders: [...main, ...extra] },
      retreat_phase: null,
      adjustment_phase: null,
    });
    expect(orders.some((o) => o.status === "invalid")).toBe(false);
    expect(orders).toContain(extra[2]);
    expect(orders).toHaveLength(main.length + 1);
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

describe("dislodgerLocations", () => {
  const after: BoardUnit[] = [
    { power: "g", kind: "a", location: "bur" },
    { power: "g", kind: "a", location: "ruh" },
    { power: "f", kind: "a", location: "mar" },
    { power: "e", kind: "f", location: "nth" },
  ];

  it("撤退フェイズのあと、撃退して移動したユニットの位置を返す", () => {
    const disband = order({ power: "f", location: "bur", order_kind: "disband", status: "unresolved" });
    expect([...dislodgerLocations(season({ status: "closed", orders: [disband] }), after)]).toEqual(["bur"]);
  });

  it("撤退フェイズ中は返さない", () => {
    expect(dislodgerLocations(season({ status: "open", orders: [] }), after).size).toBe(0);
  });

  it("撃退のない移動（空いた地域への移動）は返さない", () => {
    expect(dislodgerLocations(season({ status: "closed", orders: [] }), after).size).toBe(0);
  });

  it("調整フェイズで解体されて地図にいなければ返さない", () => {
    const disband = order({ power: "f", location: "bur", order_kind: "disband", status: "unresolved" });
    const units = after.filter((u) => u.location !== "bur");
    expect(dislodgerLocations(season({ status: "closed", orders: [disband] }), units).size).toBe(0);
  });
});

describe("disbandedInAdjustment", () => {
  it("調整フェイズが締め切られたら、解体されたユニットを返す", () => {
    const result = season(
      { status: "closed", orders: [] },
      {
        status: "closed",
        orders: [
          order({ power: "f", location: "mar", order_kind: "disband", status: "valid" }),
          order({ power: "g", location: "kie", unit_kind: "f", order_kind: "build", status: "valid" }),
        ],
      },
    );
    expect(disbandedInAdjustment(result)).toEqual([{ power: "f", kind: "a", location: "mar" }]);
  });

  it("調整フェイズ中は返さない", () => {
    const result = season(
      { status: "closed", orders: [] },
      { status: "open", orders: [order({ power: "f", location: "mar", order_kind: "disband", status: "valid" })] },
    );
    expect(disbandedInAdjustment(result)).toEqual([]);
  });

  it("無効な解体は返さない", () => {
    const result = season(
      { status: "closed", orders: [] },
      { status: "closed", orders: [order({ power: "f", location: "mar", order_kind: "disband", status: "invalid" })] },
    );
    expect(disbandedInAdjustment(result)).toEqual([]);
  });
});

describe("builtLocations", () => {
  const units: BoardUnit[] = [
    { power: "g", kind: "f", location: "kie" },
    { power: "r", kind: "f", location: "stp_sc" },
    { power: "f", kind: "a", location: "par" },
  ];
  const builds = [
    order({ power: "g", location: "kie", unit_kind: "f", order_kind: "build", status: "valid" }),
    order({ power: "r", location: "stp_sc", unit_kind: "f", order_kind: "build", status: "valid" }),
  ];

  it("調整フェイズが締め切られたら、増設されたユニットの位置を返す", () => {
    const result = season({ status: "closed", orders: [] }, { status: "closed", orders: builds });
    expect([...builtLocations(result, units)]).toEqual(["kie", "stp_sc"]);
  });

  it("調整フェイズ中は返さない", () => {
    const result = season({ status: "closed", orders: [] }, { status: "open", orders: builds });
    expect(builtLocations(result, units).size).toBe(0);
  });

  it("無効な増設は返さない", () => {
    const result = season(
      { status: "closed", orders: [] },
      { status: "closed", orders: [order({ power: "f", location: "par", order_kind: "build", status: "invalid" })] },
    );
    expect(builtLocations(result, units).size).toBe(0);
  });
});

describe("draftArrowOrders", () => {
  const units: BoardUnit[] = [
    { power: "f", kind: "a", location: "par" },
    { power: "f", kind: "a", location: "mar" },
    { power: "f", kind: "f", location: "eng" },
    { power: "g", kind: "a", location: "mun" },
    { power: "e", kind: "a", location: "lon" },
  ];
  const input = (o: Partial<OrderInput> & Pick<OrderInput, "location" | "order_kind">): OrderInput => ({
    unit_power: "f",
    unit_kind: "a",
    ...o,
  });

  it("自国の命令は濃く、他国の動きを支援・輸送するときは、その動きを薄い矢印で足す", () => {
    const arrows = draftArrowOrders(
      [
        input({ location: "par", order_kind: "support", target_location: "mun", target_dest: "bur" }),
        input({ location: "mar", order_kind: "hold" }),
        input({ location: "eng", unit_kind: "f", order_kind: "convoy", target_location: "lon", target_dest: "bre" }),
      ],
      units,
    );
    expect(arrows.filter((a) => a.faint)).toEqual([
      expect.objectContaining({ power: "g", location: "mun", order_kind: "move", dest: "bur" }),
      expect.objectContaining({ power: "e", location: "lon", order_kind: "move", dest: "bre", via_convoy: true }),
    ]);
    expect(arrows.filter((a) => !a.faint)).toHaveLength(3);
  });

  it("自国ユニットの支援は、対象がそのとおり動くなら足さず、違う命令なら薄く足す", () => {
    const support = input({ location: "par", order_kind: "support", target_location: "mar", target_dest: "bur" });
    const matched = draftArrowOrders(
      [support, input({ location: "mar", order_kind: "move", dest: "bur" })],
      units,
    );
    expect(matched.some((a) => a.faint)).toBe(false);
    const mismatched = draftArrowOrders([support, input({ location: "mar", order_kind: "hold" })], units);
    expect(mismatched.filter((a) => a.faint)).toEqual([
      expect.objectContaining({ power: "f", location: "mar", dest: "bur" }),
    ]);
  });

  it("維持の支援と、対象を選び終えていない支援には足さない", () => {
    const arrows = draftArrowOrders(
      [
        input({ location: "par", order_kind: "support", target_location: "mun" }),
        input({ location: "mar", order_kind: "support" }),
      ],
      units,
    );
    expect(arrows.some((a) => a.faint)).toBe(false);
  });
});
