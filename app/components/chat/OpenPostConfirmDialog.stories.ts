import type { Meta, StoryObj } from "@storybook/react-vite";

import { expect, fn, userEvent, within } from "storybook/test";

import { OpenPostConfirmDialog } from "./OpenPostConfirmDialog";

const meta = {
  title: "Components/Chat/OpenPostConfirmDialog",
  component: OpenPostConfirmDialog,
  tags: ["autodocs"],
  args: {
    message: "フランスです。今季もよろしくお願いします。",
    faceType: "girls",
    power: "f",
    onConfirm: fn(),
    onCancel: fn(),
  },
} satisfies Meta<typeof OpenPostConfirmDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 担当国としてオープンチャンネルに発言する前の確認 */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const dialog = within(within(canvasElement.ownerDocument.body).getByRole("dialog"));
    await expect(dialog.getByRole("heading", { name: "オープンチャンネルに発言します" })).toBeInTheDocument();
    await expect(dialog.getByText("全員に公開されますが、よろしいですか？")).toBeInTheDocument();
    await expect(dialog.getByText("フランスです。今季もよろしくお願いします。")).toBeInTheDocument();
    // 誤爆を防ぐため、開いたときはキャンセルにフォーカスが当たる
    await expect(dialog.getByRole("button", { name: "キャンセル" })).toHaveFocus();
  },
};

/** 「発言する」を押すと onConfirm を呼ぶ */
export const Confirm: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = within(within(canvasElement.ownerDocument.body).getByRole("dialog"));
    await userEvent.click(dialog.getByRole("button", { name: "発言する" }));
    await expect(args.onConfirm).toHaveBeenCalledOnce();
    await expect(args.onCancel).not.toHaveBeenCalled();
  },
};

/** 「キャンセル」を押すと onCancel を呼ぶ（入力欄の文章は残す） */
export const Cancel: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = within(within(canvasElement.ownerDocument.body).getByRole("dialog"));
    await userEvent.click(dialog.getByRole("button", { name: "キャンセル" }));
    await expect(args.onCancel).toHaveBeenCalledOnce();
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
};

/** Esc でもキャンセルになる */
export const CancelByEscape: Story = {
  play: async ({ args, canvasElement }) => {
    // userEvent.keyboard の Esc は作り物のキー入力なので、ブラウザはダイアログの cancel を出さない。
    // Esc を押したときにブラウザが出すのと同じ cancel を直接送る
    const dialog = within(canvasElement.ownerDocument.body).getByRole("dialog");
    const event = new Event("cancel", { cancelable: true });
    dialog.dispatchEvent(event);
    await expect(args.onCancel).toHaveBeenCalledOnce();
    // 閉じるかは親が message を null にして決める（ブラウザに勝手に閉じさせない）
    await expect(event.defaultPrevented).toBe(true);
  },
};

/** 長い発言（本文は枠の中でスクロールする） */
export const LongMessage: Story = {
  args: {
    message: Array.from(
      { length: 20 },
      (_, i) => `${i + 1} 行目：ドイツとの国境では、ブルゴーニュに軍を置かないことを約束します。`,
    ).join("\n"),
  },
};

/** 滅亡した国（Ghost 発言。アイコンは白黒） */
export const DefeatedPower: Story = {
  args: { power: "g", defeated: true, message: "まだ見ています。" },
};

/** message が null なら閉じている */
export const Closed: Story = {
  args: { message: null },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement.ownerDocument.body).queryByRole("dialog")).toBeNull();
  },
};
