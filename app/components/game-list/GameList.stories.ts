import type { Meta, StoryObj } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoutesStub } from "react-router";

import { expect, within } from "storybook/test";

import type { GameSummary } from "~/lib/game";
import { GameList } from "./GameList";

const game = (overrides: Partial<GameSummary>): GameSummary => ({
  game_uuid: crypto.randomUUID(),
  game_number: 42,
  status: "in_progress",
  season: "1901 年春",
  next_update_at: "2026-05-10 20:00",
  regulation: {
    face_type: "girls",
    progress_mode: "scheduled",
    duration_type: "normal",
  },
  player_count: 7,
  is_owner: false,
  is_private: false,
  owner: { username: "asagi", global_name: "あさぎ" },
  result: null,
  final_season: null,
  ...overrides,
});

const meta = {
  title: "Components/GameList",
  component: GameList,
  tags: ["autodocs"],
  // 各行が <Link> で、押した卓の表示に useNavigation を使うので、データルーターの中で描く
  decorators: [
    (Story) =>
      createElement(
        createRoutesStub([
          { path: "*", Component: () => createElement(Story) },
        ]),
      ),
  ],
  args: {
    emptyMessage: "現在参加している卓はありません",
  },
} satisfies Meta<typeof GameList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    games: [
      game({ game_uuid: "a" }),
      game({
        game_uuid: "b",
        game_number: null,
        status: "preparing",
        season: null,
        next_update_at: null,
        player_count: 3,
        is_private: true,
        regulation: {
          face_type: "flags",
          progress_mode: "consensus",
          duration_type: "short",
        },
      }),
      game({
        game_uuid: "c",
        game_number: 12,
        status: "closed",
        season: "1908 年秋",
      }),
      game({
        game_uuid: "d",
        game_number: 7,
        status: "aborted",
        season: "1902 年春",
      }),
      // 採番前（開始前）に中止した卓
      game({
        game_uuid: "e",
        game_number: null,
        status: "aborted",
        season: null,
        owner: { username: "kami", global_name: "神保" },
      }),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("link", { name: /第 42 卓/ }),
    ).toHaveAttribute("href", "/games/a/enter");
    // 募集中の卓は卓番号の代わりに卓主の名前を出す
    await expect(
      canvas.getByRole("link", { name: /卓主：あさぎ（@asagi）/ }),
    ).toHaveAttribute("href", "/games/b/enter");
    // 採番前に中止した卓も、卓番号の代わりに卓主の名前を出す
    await expect(
      canvas.getByRole("link", { name: /卓主：神保（@kami）/ }),
    ).toHaveAttribute("href", "/games/e/enter");
    // 鍵卓の行にだけ鍵の印が出る
    await expect(canvas.getAllByRole("img", { name: "鍵卓" })).toHaveLength(1);
  },
};

const recruiting = (overrides: Partial<GameSummary>) =>
  game({
    game_number: null,
    status: "preparing",
    season: null,
    next_update_at: "2026-12-15 19:00",
    player_count: 3,
    ...overrides,
  });

/** 募集中の卓の見出し（表示名のない卓主・長い名前・卓主が見つからない卓） */
export const Recruiting: Story = {
  args: {
    games: [
      recruiting({
        game_uuid: "a",
        owner: { username: "nameless", global_name: null },
      }),
      recruiting({
        game_uuid: "b",
        is_private: true,
        owner: {
          username: "very_long_username_for_test",
          global_name: "とても長い表示名のユーザーさんです",
        },
      }),
      recruiting({ game_uuid: "c", owner: null }),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // 表示名がなければユーザー名を出す
    await expect(
      canvas.getByRole("link", { name: /卓主：nameless（@nameless）/ }),
    ).toBeInTheDocument();
    // 卓主が見つからない卓は今までどおり
    await expect(
      canvas.getByRole("link", { name: /番号未定/ }),
    ).toHaveAttribute("href", "/games/c/enter");
  },
};

/** 終了した卓（感想戦中・クローズ済み） */
export const Closed: Story = {
  args: {
    games: [
      game({
        game_uuid: "a",
        game_number: 30,
        status: "solo",
        season: null,
        result: "solo",
        final_season: "1907 年秋",
      }),
      game({
        game_uuid: "b",
        game_number: 29,
        status: "closed",
        season: null,
        next_update_at: null,
        result: "draw",
        final_season: "1905 年春",
      }),
      game({
        game_uuid: "c",
        game_number: 28,
        status: "closed",
        season: null,
        next_update_at: null,
        result: "solo",
        final_season: "1910 年秋",
      }),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // 感想戦中のシーズンは「感想戦」、次回更新あり
    const debrief = canvas.getByRole("link", { name: /第 30 卓/ });
    await expect(debrief).toHaveTextContent("感想戦");
    await expect(debrief).toHaveTextContent("次回更新");
    // クローズした卓は勝敗のまま・最終シーズン・次回更新なし
    const closed = canvas.getByRole("link", { name: /第 29 卓/ });
    await expect(closed).toHaveTextContent("引き分け");
    await expect(closed).toHaveTextContent("最終シーズン1905 年春");
    await expect(closed).not.toHaveTextContent("次回更新");
    await expect(canvas.queryByText("クローズ")).not.toBeInTheDocument();
  },
};

/** 0 件のときはメッセージを出す */
export const Empty: Story = {
  args: { games: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("現在参加している卓はありません"),
    ).toBeInTheDocument();
  },
};

/** 取得に失敗したとき */
export const Failed: Story = {
  args: { games: null },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toBeInTheDocument();
  },
};
