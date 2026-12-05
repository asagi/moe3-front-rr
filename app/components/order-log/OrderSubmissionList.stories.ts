import type { Meta, StoryObj } from "@storybook/react-vite";

import { expect, within } from "storybook/test";

import { orderSubmissions } from "./fixtures/order-submissions";
import { OrderSubmissionList } from "./OrderSubmissionList";

const meta = {
  title: "Components/OrderLog/OrderSubmissionList",
  component: OrderSubmissionList,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: { faceType: "girls", submissions: orderSubmissions },
} satisfies Meta<typeof OrderSubmissionList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 成功・失敗・視点変更・初期値に戻す・読み取れない命令 */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const items = canvas.getAllByRole("article");
    await expect(items).toHaveLength(orderSubmissions.length);

    // フェイズ違いで失敗した確定に、送られた命令が出る
    const conflict = within(items[0]);
    await expect(conflict.getByText("失敗（フェイズ違い）")).toBeInTheDocument();
    await expect(conflict.getByText("A Nwy → Bel（海路）")).toBeInTheDocument();
    await expect(conflict.getByText("F Nth 輸送 Nwy → Bel")).toBeInTheDocument();
    await expect(conflict.getByText("1902 年春 メインフェイズ")).toBeInTheDocument();

    // 視点変更で管理者が操作した確定と、仮定命令
    const impersonated = within(items[1]);
    await expect(impersonated.getByText("成功")).toBeInTheDocument();
    await expect(impersonated.getByText(/視点変更で操作/)).toBeInTheDocument();
    await expect(impersonated.getByText("（仮定：ドイツ）")).toBeInTheDocument();

    await expect(within(items[3]).getByText(/命令なし/)).toBeInTheDocument();
    await expect(within(items[4]).getByText("担当国なし")).toBeInTheDocument();
    await expect(within(items[4]).getByText("（不明なユーザー）")).toBeInTheDocument();
    await expect(within(items[4]).getByText("失敗（権限なし）")).toBeInTheDocument();
    await expect(within(items[4]).getByText("命令を読み取れませんでした")).toBeInTheDocument();
  },
};

/** 記録がないとき */
export const Empty: Story = {
  args: { submissions: [] },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("確定の記録はありません"),
    ).toBeInTheDocument();
  },
};
