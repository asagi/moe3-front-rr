import type { Meta, StoryObj } from "@storybook/react-vite";

import { createElement, useState } from "react";

import { expect, fn, userEvent, within } from "storybook/test";

import { GameComment, type GameCommentProps } from "./GameComment";

/**
 * 「保存する」を押すと、少し待ってから保存できたことにして、コメントを書き換える枠。
 * 卓情報ページ（ルート）が保存のあとに卓を読み直すのと同じ流れを、Storybook の中だけで再現する
 */
const SavingComment = (props: GameCommentProps) => {
  const [comment, setComment] = useState(props.comment);
  const [submitting, setSubmitting] = useState(false);
  return createElement(GameComment, {
    ...props,
    comment,
    submitting,
    onSave: (value) => {
      props.onSave?.(value);
      setSubmitting(true);
      setTimeout(() => {
        setSubmitting(false);
        setComment(value.trim() || null);
      }, 600);
    },
  });
};

const meta = {
  title: "Components/GameInfo/GameComment",
  component: GameComment,
  tags: ["autodocs"],
  args: {
    comment: "初心者歓迎です。\nのんびり進めたいので、チャットは気軽にどうぞ。",
    editable: false,
    onSave: fn(),
  },
} satisfies Meta<typeof GameComment>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 卓主以外：読むだけ */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/初心者歓迎です。/)).toBeInTheDocument();
    await expect(canvas.queryByRole("button", { name: "編集" })).toBeNull();
  },
};

/** 卓主以外でコメントがなければ何も出さない */
export const EmptyForOthers: Story = {
  args: { comment: null },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.textContent).toBe("");
  },
};

/** 卓主：コメントがなければ「書く」 */
export const EmptyForOwner: Story = {
  args: { comment: null, editable: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("コメントはまだありません。")).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "書く" })).toBeInTheDocument();
  },
};

/** 卓主：編集している途中（入力欄・文字数・ボタンの見た目を見る。保存はしない） */
export const EditByOwner: Story = {
  args: { editable: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "編集" }));
    const input = canvas.getByRole("textbox", { name: "コメント" });
    // 変えていないうちは保存できない
    await expect(canvas.getByRole("button", { name: "保存する" })).toBeDisabled();
    await userEvent.clear(input);
    await userEvent.type(input, "あと 2 人募集中！");
    await expect(canvas.getByRole("button", { name: "保存する" })).toBeEnabled();
  },
};

/** 卓主：編集して保存する（保存が終わると編集を閉じ、新しいコメントを出す） */
export const SaveByOwner: Story = {
  args: { editable: true },
  render: (args) => createElement(SavingComment, args),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "編集" }));
    const input = canvas.getByRole("textbox", { name: "コメント" });
    await userEvent.clear(input);
    await userEvent.type(input, "あと 2 人募集中！");
    await userEvent.click(canvas.getByRole("button", { name: "保存する" }));
    await expect(args.onSave).toHaveBeenCalledWith("あと 2 人募集中！");
    await expect(await canvas.findByText("あと 2 人募集中！")).toBeInTheDocument();
    await expect(canvas.queryByRole("textbox", { name: "コメント" })).toBeNull();
  },
};

/** 500 文字を超えると保存できない */
export const TooLong: Story = {
  args: { editable: true, comment: null },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "書く" }));
    const input = canvas.getByRole("textbox", { name: "コメント" });
    await userEvent.click(input);
    await userEvent.paste("あ".repeat(501));
    await expect(
      canvas.getByText("コメントは 500 文字以内で入力してください"),
    ).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "保存する" })).toBeDisabled();
  },
};
