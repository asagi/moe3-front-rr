import type { Meta, StoryObj } from "@storybook/react-vite";

import { createElement } from "react";

import { expect, within } from "storybook/test";

import { ChatComposer } from "./ChatComposer";

const meta = {
  title: "Components/Chat/ChatComposer",
  component: ChatComposer,
  tags: ["autodocs"],
  args: {
    sender: { kind: "power", faceType: "girls", power: "f" },
  },
} satisfies Meta<typeof ChatComposer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 担当国として発言する（オープンチャンネル。全員に公開される旨の注意を出す） */
export const Power: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("この発言はただちに全員に公開されます。"),
    ).toBeInTheDocument();
  },
};

/** 密談（入力欄を密談の発言と同じ青系にする。公開の注意は出さない） */
export const Group: Story = {
  args: { channelKind: "group" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByText(
        "この発言はただちに全員に公開されます。",
      ),
    ).not.toBeInTheDocument();
  },
};

/** 独り言（入力欄を独り言と同じ暗いグレー地に白字にする） */
export const Personal: Story = {
  args: { channelKind: "personal" },
};

/** 滅亡した国（オープンチャンネルへの発言は Ghost 発言になる。アイコンは白黒） */
export const DefeatedPower: Story = {
  args: {
    sender: { kind: "power", faceType: "girls", power: "f", defeated: true },
  },
};

/** 滅亡した国の密談（書き込めない） */
export const DefeatedGroup: Story = {
  args: {
    sender: { kind: "power", faceType: "girls", power: "f", defeated: true },
    disabledReason: "滅亡したため密談には書き込めません",
  },
};

/** 開戦前夜・感想戦は Discord のアバター */
export const DiscordUser: Story = {
  args: { sender: { kind: "user", name: "asagi", avatarUrl: null } },
};

/** 管理者モード中の管理人発言 */
export const Admin: Story = {
  args: { sender: { kind: "admin", faceType: "girls" } },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByLabelText("管理人として発言"),
    ).toBeInTheDocument();
    // 管理人発言は全員向けと分かっているので、公開の注意は出さない
    await expect(
      within(canvasElement).queryByText(
        "この発言はただちに全員に公開されます。",
      ),
    ).not.toBeInTheDocument();
  },
};

/** 送信 API ができるまでの表示（理由を入力欄に出す） */
export const Disabled: Story = {
  args: { disabledReason: "発言の送信は準備中です" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("textbox")).toBeDisabled();
    await expect(
      canvas.getByPlaceholderText("発言の送信は準備中です"),
    ).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "送信" })).toBeDisabled();
  },
};

/** 送信に失敗したとき */
export const WithError: Story = {
  args: { error: "担当国が滅亡したため、書き込めません。" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("alert")).toHaveTextContent(
      "滅亡",
    );
  },
};

/** 何か入力するまで送信ボタンは押せない */
export const SendEnabledAfterInput: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "送信" });
    await expect(button).toBeDisabled();
    await userEvent.type(canvas.getByRole("textbox"), "こんにちは");
    await expect(button).toBeEnabled();
  },
};

/** 書きかけがあってシーズンが進んだとき（移らずにお知らせを出す） */
export const NewSeasonNotice: Story = {
  args: {
    notice: createElement(
      "span",
      null,
      "1901 年秋が始まりました ",
      createElement("a", { href: "#" }, "オープンチャンネルへ"),
    ),
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(/1901 年秋が始まりました/),
    ).toBeInTheDocument();
  },
};
