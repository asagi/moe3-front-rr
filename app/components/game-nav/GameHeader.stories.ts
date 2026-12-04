import type { Meta, StoryObj } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoutesStub } from "react-router";

import { expect, within } from "storybook/test";

import { type SeasonPageKind, buildSeasonNav } from "~/lib/season-nav";
import { GameHeader } from "./GameHeader";

const ORDERS = "/games/00000000-0000-0000-0000-000000000001/orders";

const meta = {
  title: "Components/GameNav/GameHeader",
  component: GameHeader,
  tags: ["autodocs"],
  // < > などのボタンが useNavigation を使うので、データルーターの中で描く
  decorators: [
    (Story) =>
      createElement(
        createRoutesStub([
          { path: "*", Component: () => createElement(Story) },
        ]),
      ),
  ],
  args: { numberLabel: null, title: "卓情報" },
} satisfies Meta<typeof GameHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 開始前（卓番号の採番前） */
export const BeforeStart: Story = {};

/** 開始後は卓番号を付ける */
export const Started: Story = {
  args: { numberLabel: "#001" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("heading", { name: "#001： 卓情報" }),
    ).toBeInTheDocument();
  },
};

const G = "00000000-0000-0000-0000-000000000001";
const SEASONS = ["ready", "1901s", "1901f", "1902s"];
const OPEN = `/games/${G}/chat/open`;
/** 画面の種類とシーズンから、レイアウトと同じ決め方でリンク先を作る（参加者として） */
const nav = (
  kind: SeasonPageKind,
  season: string,
  pathname: string,
  latestIsOrders = false,
) =>
  buildSeasonNav({
    gameUuid: G,
    kind,
    seasons: SEASONS,
    season,
    pathname,
    search: season === SEASONS.at(-1) ? "" : `?season=${season}`,
    ordersEnabled: true,
    latestIsOrders,
    latestChatPath: OPEN,
  });

/** 命令画面で過去のシーズンを見ている（|< << < [シーズン] > >> >|） */
export const SeasonNavOrders: Story = {
  args: {
    numberLabel: "#001",
    title: "1901 年秋",
    seasonNav: nav("orders", "1901f", ORDERS),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // |< は開戦前夜の外交（命令画面ではない）
    await expect(
      canvas.getByRole("link", { name: "開戦前夜へ" }),
    ).toHaveAttribute("href", `/games/${G}/chat?season=ready`);
    await expect(
      canvas.getByRole("link", { name: "前のシーズンへ" }),
    ).toHaveAttribute("href", `${ORDERS}?season=1901s`);
    // < はこのシーズンの外交、> は次のシーズン（最新）なので >| と同じオープンチャンネル
    await expect(
      canvas
        .getAllByRole("link", { name: "外交画面へ" })
        .map((a) => a.getAttribute("href")),
    ).toEqual([`/games/${G}/chat?season=1901f`, OPEN]);
    // 次のシーズンが最新なので、>> も >| と同じオープンチャンネル
    await expect(
      canvas.getByRole("link", { name: "次のシーズンへ" }),
    ).toHaveAttribute("href", OPEN);
    await expect(
      canvas.getByRole("link", { name: "最新のシーズンへ" }),
    ).toHaveAttribute("href", OPEN);
  },
};

/** 最新が撤退・調整フェイズのとき、>| は最新のシーズンの命令画面 */
export const SeasonNavLatestRetreat: Story = {
  args: {
    numberLabel: "#001",
    title: "1901 年秋",
    seasonNav: nav("orders", "1901f", ORDERS, true),
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("link", { name: "最新のシーズンへ" }),
    ).toHaveAttribute("href", ORDERS);
  },
};

/** 外交画面（チャット）で過去のシーズンを見ている */
export const SeasonNavChat: Story = {
  args: {
    numberLabel: "#001",
    title: "1901 年秋",
    seasonNav: nav("chat", "1901f", `/games/${G}/chat/efg`),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // < は前のシーズンの命令、> はこのシーズンの命令
    await expect(
      canvas
        .getAllByRole("link", { name: "命令画面へ" })
        .map((a) => a.getAttribute("href")),
    ).toEqual([`${ORDERS}?season=1901s`, `${ORDERS}?season=1901f`]);
  },
};

/** 最新のシーズンの命令画面（タブバーから開く）。> >> >| は押せず、< はオープンチャンネル */
export const SeasonNavLatestOrders: Story = {
  args: {
    numberLabel: "#001",
    title: "1902 年春",
    seasonNav: nav("orders", "1902s", ORDERS),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getAllByRole("link", { name: "外交画面へ" })[0],
    ).toHaveAttribute("href", OPEN);
    await expect(
      canvas.getByRole("link", { name: "次のシーズンへ" }),
    ).toHaveAttribute("aria-disabled", "true");
    await expect(
      canvas.getByRole("link", { name: "最新のシーズンへ" }),
    ).not.toHaveAttribute("href");
  },
};

/** 最新のシーズンのオープンチャンネル（後ろへのボタンはすべてグレーアウト） */
export const SeasonNavLatest: Story = {
  args: {
    numberLabel: "#001",
    title: "1902 年春",
    seasonNav: nav("chat", "1902s", OPEN),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // > は最新のシーズンの命令画面へは行かない（命令画面はタブバーから開く）。
    // 行き先がないので、読み上げは「外交・命令の切り替え」になる
    await expect(
      canvas.getByRole("link", { name: "外交・命令の切り替え" }),
    ).toHaveAttribute("aria-disabled", "true");
    await expect(
      canvas.getByRole("link", { name: "次のシーズンへ" }),
    ).toHaveAttribute("aria-disabled", "true");
    await expect(
      canvas.getByRole("link", { name: "最新のシーズンへ" }),
    ).not.toHaveAttribute("href");
  },
};

/** 開戦前夜の外交画面（前へのボタンはすべてグレーアウト） */
export const SeasonNavFirst: Story = {
  args: {
    numberLabel: "#001",
    title: "開戦前夜",
    seasonNav: nav("chat", "ready", `/games/${G}/chat/open`),
  },
};

/** 1901 年春の外交画面（<< は |< と同じ開戦前夜でも押せる） */
export const SeasonNavSecond: Story = {
  args: {
    numberLabel: "#001",
    title: "1901 年春",
    seasonNav: nav("chat", "1901s", `/games/${G}/chat/open`),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("link", { name: "前のシーズンへ" }),
    ).toHaveAttribute("href", `/games/${G}/chat/open?season=ready`);
    await expect(
      canvas.getByRole("link", { name: "開戦前夜へ" }),
    ).toHaveAttribute("href", `/games/${G}/chat/open?season=ready`);
  },
};

/** 現在のシーズン（フェイズ名を添える。狭い画面ではフェイズ名ごと 2 行目に回る） */
export const WithPhase: Story = {
  args: {
    numberLabel: "#001",
    title: "1902 年春",
    phase: "撤退フェイズ",
    seasonNav: nav("orders", "1902s", ORDERS, true),
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("heading", {
        name: "#001： 1902 年春 撤退フェイズ",
      }),
    ).toBeInTheDocument();
  },
};
