import type { OrderSubmission } from "~/lib/order-log";

const bob = { username: "dummy_bob", global_name: "ボブ", avatar_url: null };
const admin = { username: "asagix", global_name: "Asagi", avatar_url: null };

/** ストーリー用の確定の履歴（新しい順） */
export const orderSubmissions: OrderSubmission[] = [
  // フェイズが進んだ後に確定しようとして失敗
  {
    id: 5,
    created_at: "2026-12-05 21:00:12",
    user: bob,
    actor: null,
    power: "e",
    season: "1902s",
    phase_kind: "main",
    status: 409,
    error_code: "phase_conflict",
    orders: [
      { unit_power: "e", unit_kind: "a", location: "nwy", order_kind: "move", dest: "bel", via_convoy: true },
      { unit_power: "e", unit_kind: "f", location: "nth", order_kind: "convoy", target_location: "nwy", target_dest: "bel" },
    ],
  },
  // 管理者が視点変更で確定（仮定命令つき）
  {
    id: 4,
    created_at: "2026-12-05 20:41:03",
    user: bob,
    actor: admin,
    power: "e",
    season: "1902s",
    phase_kind: "main",
    status: 200,
    error_code: null,
    orders: [
      { unit_power: "e", unit_kind: "a", location: "nwy", order_kind: "hold" },
      { unit_power: "e", unit_kind: "f", location: "nth", order_kind: "support", target_location: "nwy" },
      { unit_power: "g", unit_kind: "a", location: "kie", order_kind: "move", dest: "hol" },
    ],
  },
  // 候補にない命令で失敗
  {
    id: 3,
    created_at: "2026-12-05 19:58:47",
    user: bob,
    actor: null,
    power: "e",
    season: "1902s",
    phase_kind: "main",
    status: 400,
    error_code: "invalid_order",
    orders: [{ unit_power: "e", unit_kind: "a", location: "nwy", order_kind: "move", dest: "mun" }],
  },
  // すべて初期値に戻す
  {
    id: 2,
    created_at: "2026-12-04 08:15:00",
    user: bob,
    actor: null,
    power: "e",
    season: "1901f",
    phase_kind: "adjustment",
    status: 200,
    error_code: null,
    orders: [],
  },
  // 担当国のないユーザー（見つからないユーザー）が確定しようとして拒否された。命令は読み取れなかった
  {
    id: 1,
    created_at: "2026-12-03 23:59:59",
    user: { username: "", global_name: null, avatar_url: null },
    actor: null,
    power: null,
    season: "1901f",
    phase_kind: "retreat",
    status: 403,
    error_code: "forbidden",
    orders: null,
  },
];
