import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import Board from "./Board";
import pattern01 from "./fixtures/pattern01.json";
import pattern02 from "./fixtures/pattern02.json";
import pattern03 from "./fixtures/pattern03.json";

const meta = {
  title: "Components/Board",
  component: Board,
  parameters: {
    layout: "padded",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Board>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    boardData: undefined,
  },
};

export const Pattern01: Story = {
  args: {
    boardData: pattern01,
  },
};

export const Pattern02: Story = {
  args: {
    boardData: pattern02,
  },
};

export const Pattern03: Story = {
  args: {
    boardData: pattern03,
  },
};

/** 地域を押せる（盤面の編集）。選んだ地域は赤枠で強調する */
export const Selectable: Story = {
  args: {
    boardData: undefined,
    onProvinceSelect: fn(),
    selectedCode: "par",
  },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "ブルゴーニュ" }));
    await expect(args.onProvinceSelect).toHaveBeenCalledWith("bur");
  },
};

/**
 * 撤退フェイズ。敗退したユニット（ブルゴーニュのフランス陸軍）に × を重ね、
 * 攻めてきたユニット（ドイツ陸軍）は移動前の位置（ミュンヘン）に描く
 */
export const Retreat: Story = {
  args: {
    boardData: {
      units: [
        { power: "f", kind: "a", location: "bur", dislodged: true },
        { power: "g", kind: "a", location: "mun" },
        { power: "f", kind: "a", location: "mar" },
        { power: "g", kind: "a", location: "ruh" },
        { power: "g", kind: "f", location: "kie", built: true },
      ],
    },
  },
};

/**
 * 撤退フェイズのあと。敵ユニットを撃退して移動してきたユニット（ブルゴーニュのドイツ陸軍）の
 * 周りに八芒星の枠を敷く
 */
export const AfterRetreat: Story = {
  args: {
    boardData: {
      units: [
        { power: "g", kind: "a", location: "bur", dislodger: true },
        { power: "f", kind: "a", location: "mar" },
        { power: "g", kind: "a", location: "ruh" },
        { power: "f", kind: "a", location: "pic" },
      ],
    },
  },
};

/**
 * 調整フェイズのあと。解体されたユニット（マルセイユのフランス陸軍）を半透明で描き、放射状の短い線で囲む（× は付けない）。
 * 増設されたユニット（キールのドイツ海軍）は〇で囲む
 */
export const AfterAdjustment: Story = {
  args: {
    boardData: {
      units: [
        { power: "g", kind: "a", location: "bur", dislodger: true },
        { power: "f", kind: "a", location: "mar", disbanded: true },
        { power: "g", kind: "a", location: "ruh" },
        { power: "g", kind: "f", location: "kie", built: true },
      ],
    },
  },
};
