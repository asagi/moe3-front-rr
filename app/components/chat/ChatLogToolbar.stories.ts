import type { Meta, StoryObj } from "@storybook/react-vite";

import { expect, fn, userEvent, within } from "storybook/test";

import { NO_POWER_FILTER } from "~/lib/chat";

import { ChatLogToolbar } from "./ChatLogToolbar";

const meta = {
  title: "Components/Chat/ChatLogToolbar",
  component: ChatLogToolbar,
  tags: ["autodocs"],
  args: {
    pov: null,
    povEnabled: true,
    hidden: new Set(),
    categories: ["system", "open", "private", "personal"],
    onPovChange: fn(),
    onHiddenChange: fn(),
  },
  parameters: { layout: "padded" },
} satisfies Meta<typeof ChatLogToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 絞り込みなし */
export const Default: Story = {};

/** 視点メニューから国を選ぶ */
export const ChoosePov: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "視点変更" }));
    await userEvent.click(canvas.getByLabelText("ドイツ"));
    await expect(args.onPovChange).toHaveBeenCalledWith("g");
  },
};

/** フィルタで独り言を外す */
export const HidePersonal: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "フィルタ" }));
    await userEvent.click(canvas.getByLabelText("独り言"));
    await expect(args.onHiddenChange).toHaveBeenCalledWith(
      new Set(["personal"]),
    );
  },
};

/** 視点とフィルタで絞り込み中（アイコンの色が変わる） */
export const Narrowed: Story = {
  args: { pov: "g", hidden: new Set(["system"]) },
};

/** 参加者（密談を「自国の密談」と「他国間の密談」に分け、他国間の密談を外す） */
export const HideOthersPrivate: Story = {
  args: {
    categories: ["system", "open", "private", "othersPrivate", "personal"],
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "フィルタ" }));
    await expect(canvas.getByLabelText("自国の密談")).toBeChecked();
    await userEvent.click(canvas.getByLabelText("他国間の密談"));
    await expect(args.onHiddenChange).toHaveBeenCalledWith(
      new Set(["othersPrivate"]),
    );
  },
};

/** 進行中の卓（独り言はフィルタに出さない） */
export const InProgress: Story = {
  args: { categories: ["system", "open", "private"] },
};

/** 開戦前夜・感想戦（視点変更は使えない） */
export const OffGameSeason: Story = {
  args: { povEnabled: false },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "視点変更" }),
    ).toBeDisabled();
  },
};

/** フィルタで国ごと（と管理人）に表示・非表示を切り替える（OR：発言者で隠す） */
export const HidePower: Story = {
  args: { powerFilter: NO_POWER_FILTER, onPowerFilterChange: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "フィルタ" }));
    await expect(
      canvas.getByRole("switch", { name: "AND で絞り込む" }),
    ).not.toBeChecked();
    await userEvent.click(canvas.getByRole("checkbox", { name: "ドイツ" }));
    await expect(args.onPowerFilterChange).toHaveBeenCalledWith({
      mode: "or",
      hidden: new Set(["g"]),
      included: new Set(),
    });
    // 管理人発言も、国と同じく末尾のチェックで隠せる
    await userEvent.click(canvas.getByRole("checkbox", { name: "管理人" }));
    await expect(args.onPowerFilterChange).toHaveBeenLastCalledWith({
      mode: "or",
      hidden: new Set(["admin"]),
      included: new Set(),
    });
  },
};

/** 国を隠しているときは、フィルタのボタンを絞り込み中の色にする */
export const PowerHidden: Story = {
  args: {
    powerFilter: {
      mode: "or",
      hidden: new Set(["e", "g"]),
      included: new Set(),
    },
    onPowerFilterChange: fn(),
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "フィルタ" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};

/** AND に切り替えると、全部外した状態から選び直す */
export const SwitchToAnd: Story = {
  args: {
    powerFilter: { mode: "or", hidden: new Set(["e"]), included: new Set() },
    onPowerFilterChange: fn(),
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "フィルタ" }));
    await userEvent.click(
      canvas.getByRole("switch", { name: "AND で絞り込む" }),
    );
    await expect(args.onPowerFilterChange).toHaveBeenCalledWith({
      mode: "and",
      hidden: new Set(),
      included: new Set(),
    });
  },
};

/** AND：選んだ国が全員関わる発言だけを出す（管理人は選べない） */
export const AndMode: Story = {
  args: {
    powerFilter: { mode: "and", hidden: new Set(), included: new Set(["g"]) },
    onPowerFilterChange: fn(),
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "フィルタ" }),
    ).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(canvas.getByRole("button", { name: "フィルタ" }));
    await expect(
      canvas.getByRole("checkbox", { name: "ドイツ" }),
    ).toBeChecked();
    await expect(
      canvas.getByRole("checkbox", { name: "フランス" }),
    ).not.toBeChecked();
    await expect(
      canvas.getByRole("checkbox", { name: "管理人" }),
    ).toBeDisabled();
    await userEvent.click(canvas.getByRole("checkbox", { name: "フランス" }));
    await expect(args.onPowerFilterChange).toHaveBeenCalledWith({
      mode: "and",
      hidden: new Set(),
      included: new Set(["g", "f"]),
    });
  },
};
