import type { Meta, StoryObj } from "@storybook/react-vite";

import { expect, fn, userEvent, within } from "storybook/test";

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

/** 参加者（密談を「自分の密談」と「他国間の密談」に分け、他国間の密談を外す） */
export const HideOthersPrivate: Story = {
  args: {
    categories: ["system", "open", "private", "othersPrivate", "personal"],
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "フィルタ" }));
    await expect(canvas.getByLabelText("自分の密談")).toBeChecked();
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

/** フィルタで国ごと（と管理人）に表示・非表示を切り替える（発言者で隠す） */
export const HidePower: Story = {
  args: { hiddenPowers: new Set(), onHiddenPowersChange: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "フィルタ" }));
    await userEvent.click(canvas.getByRole("checkbox", { name: "ドイツ" }));
    await expect(args.onHiddenPowersChange).toHaveBeenCalledWith(
      new Set(["g"]),
    );
    // 管理人発言も、国と同じく末尾のチェックで隠せる
    await userEvent.click(canvas.getByRole("checkbox", { name: "管理人" }));
    await expect(args.onHiddenPowersChange).toHaveBeenLastCalledWith(
      new Set(["admin"]),
    );
  },
};

/** 国を隠しているときは、フィルタのボタンを絞り込み中の色にする */
export const PowerHidden: Story = {
  args: { hiddenPowers: new Set(["e", "g"]), onHiddenPowersChange: fn() },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "フィルタ" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};
