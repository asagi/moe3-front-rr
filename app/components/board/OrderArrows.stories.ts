import type { Meta, StoryObj } from "@storybook/react-vite";
import { createElement, useState } from "react";

import { expect, userEvent, within } from "storybook/test";

import { mainOrders, retreatOrders } from "~/components/orders/fixtures/orders";
import { BoardWithInfo } from "./BoardWithInfo";
import { OrderArrowsOverlay } from "./OrderArrows";
import type { ResultOrder } from "~/lib/orders";

/** 命令画面と同じく、初期配置の地図に重ねる（表示・非表示は画面側の状態） */
const ArrowsOnBoard = ({ orders }: { orders: ResultOrder[] }) => {
  const [visible, setVisible] = useState(true);
  return createElement(BoardWithInfo, {
    overlay: createElement(OrderArrowsOverlay, {
      orders,
      visible,
      onVisibleChange: setVisible,
    }),
  });
};

const meta = {
  title: "Components/Board/OrderArrows",
  component: ArrowsOnBoard,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
  args: { orders: mainOrders },
} satisfies Meta<typeof ArrowsOnBoard>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * 1901 年春の行軍結果（移動は矢印、支援は破線、輸送は点線、海路の移動は点線の矢印）。
 * 失敗・カットされた命令は薄く描く
 */
export const Main: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("button", { name: "矢印" });
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle);
  },
};

/** 行軍と撤退の結果を合わせて描く（撤退は中央に筋の入った太い二重線の矢印、解体は描かない） */
export const WithRetreat: Story = {
  args: { orders: [...mainOrders, ...retreatOrders] },
};

/** 描く命令がなければ、矢印もボタンも出さない */
export const Empty: Story = {
  args: { orders: [] },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByRole("button", { name: "矢印" }),
    ).not.toBeInTheDocument();
  },
};
