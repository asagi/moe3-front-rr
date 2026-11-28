import type { Meta, StoryObj } from "@storybook/react-vite";

import { expect, within } from "storybook/test";

import { Contact } from "./Contact";

const meta = {
  title: "Components/Contact",
  component: Contact,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
} satisfies Meta<typeof Contact>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("link", { name: "X @diplomacymoe" }),
    ).toHaveAttribute("href", "https://x.com/diplomacymoe");
    await expect(
      canvas.getByRole("link", { name: "Discord サーバーに参加する" }),
    ).toHaveAttribute("href", "https://discord.com/invite/znEdYewmgx");
  },
};
