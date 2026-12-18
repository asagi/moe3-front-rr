import type { Meta, StoryObj } from "@storybook/react-vite";
import Board from "~/components/board/Board";
import { OrderArrows } from "~/components/board/OrderArrows";
import type { Unit } from "~/components/board/types";
import type { ResultOrder } from "~/lib/orders";

/**
 * ルール解説のページ（/rules）に載せる図の元。
 * dev/guide-screenshots.mjs が、ここの地図を撮って切り抜き、public/images/rules/ に置く
 */
const RuleDiagram = ({
  units,
  orders = [],
}: {
  units?: Unit[];
  orders?: ResultOrder[];
}) => (
  <div style={{ width: 660 }}>
    <Board
      boardData={units ? { units } : undefined}
      overlay={orders.length > 0 ? <OrderArrows orders={orders} /> : undefined}
    />
  </div>
);

const meta = {
  title: "Pages/Rules/Diagrams",
  component: RuleDiagram,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof RuleDiagram>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 初期配置（1901 年春） */
export const Initial: Story = {};

/** 押し合い：パリとミュンヘンの陸軍が、同じ強さでブルゴーニュに入ろうとして、どちらも動けない */
export const Bounce: Story = {
  args: {
    units: [
      { power: "f", kind: "a", location: "par" },
      { power: "g", kind: "a", location: "mun" },
    ],
    orders: [
      { power: "f", unit_kind: "a", location: "par", order_kind: "move", status: "failure", dest: "bur" },
      { power: "g", unit_kind: "a", location: "mun", order_kind: "move", status: "failure", dest: "bur" },
    ],
  },
};

/** 支援：マルセイユの支援を受けたパリの陸軍（強さ 2）が、ミュンヘンの陸軍（強さ 1）に勝ってブルゴーニュに入る */
export const Support: Story = {
  args: {
    units: [
      { power: "f", kind: "a", location: "par" },
      { power: "f", kind: "a", location: "mar" },
      { power: "g", kind: "a", location: "mun" },
    ],
    orders: [
      { power: "f", unit_kind: "a", location: "par", order_kind: "move", status: "success", dest: "bur" },
      { power: "f", unit_kind: "a", location: "mar", order_kind: "support", status: "valid", target_location: "par", target_dest: "bur" },
      { power: "g", unit_kind: "a", location: "mun", order_kind: "move", status: "failure", dest: "bur" },
    ],
  },
};

/** 撃退：支援を受けたパリの陸軍（強さ 2）が、ブルゴーニュのドイツ陸軍（強さ 1）を追い出す */
export const Dislodge: Story = {
  args: {
    units: [
      { power: "f", kind: "a", location: "par" },
      { power: "f", kind: "a", location: "mar" },
      { power: "g", kind: "a", location: "bur" },
    ],
    orders: [
      { power: "f", unit_kind: "a", location: "par", order_kind: "move", status: "success", dest: "bur" },
      { power: "f", unit_kind: "a", location: "mar", order_kind: "support", status: "valid", target_location: "par", target_dest: "bur" },
    ],
  },
};

/** 支援のカット：ピエモンテのイタリア陸軍がマルセイユを攻め、マルセイユの支援がなくなって、パリの攻撃も失敗する */
export const Cut: Story = {
  args: {
    units: [
      { power: "f", kind: "a", location: "par" },
      { power: "f", kind: "a", location: "mar" },
      { power: "g", kind: "a", location: "bur" },
      { power: "i", kind: "a", location: "pie" },
    ],
    orders: [
      { power: "f", unit_kind: "a", location: "par", order_kind: "move", status: "failure", dest: "bur" },
      { power: "f", unit_kind: "a", location: "mar", order_kind: "support", status: "cut", target_location: "par", target_dest: "bur" },
      { power: "i", unit_kind: "a", location: "pie", order_kind: "move", status: "failure", dest: "mar" },
    ],
  },
};

/** 輸送：イギリス海峡の海軍が、ロンドンの陸軍をブレストへ運ぶ */
export const Convoy: Story = {
  args: {
    units: [
      { power: "e", kind: "a", location: "lon" },
      { power: "e", kind: "f", location: "eng" },
    ],
    orders: [
      { power: "e", unit_kind: "a", location: "lon", order_kind: "move", status: "success", dest: "bre", via_convoy: true },
      { power: "e", unit_kind: "f", location: "eng", order_kind: "convoy", status: "valid", target_location: "lon", target_dest: "bre" },
    ],
  },
};

/** 撤退：ブルゴーニュを追い出されたフランス陸軍（×）が、ピカルディへ退く */
export const Retreat: Story = {
  args: {
    units: [
      { power: "f", kind: "a", location: "bur", dislodged: true },
      { power: "g", kind: "a", location: "mun" },
      { power: "g", kind: "a", location: "ruh" },
    ],
    orders: [
      { power: "g", unit_kind: "a", location: "mun", order_kind: "move", status: "success", dest: "bur" },
      { power: "g", unit_kind: "a", location: "ruh", order_kind: "support", status: "valid", target_location: "mun", target_dest: "bur" },
      { power: "f", unit_kind: "a", location: "bur", order_kind: "retreat", status: "success", dest: "pic" },
    ],
  },
};
