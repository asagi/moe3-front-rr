import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router";

import { expect, fn, userEvent, within } from "storybook/test";

import { player } from "~/components/game-info/fixtures/players";
import { GameInfoView } from "~/components/game-info/GameInfoView";
import { GameHeader } from "~/components/game-nav/GameHeader";
import { GameTabBar } from "~/components/game-nav/GameTabBar";
import { Header, type HeaderUser } from "~/components/header/Header";
import type { GameDetail } from "~/lib/game";

const GAME_UUID = "00000000-0000-0000-0000-000000000012";

const OWNER = player("asagix", {
  is_owner: true,
  requested_power: "f",
  user: {
    discord_user_id: "1",
    username: "asagix",
    global_name: "あさぎ丸怪郎",
    avatar_url: null,
  },
});

/** 募集中の卓（卓主と 3 人が参加申請済み） */
const RECRUITING: GameDetail = {
  game_uuid: GAME_UUID,
  game_number: 12,
  status: "preparing",
  seasons: ["ready"],
  phase_kind: "ready",
  next_update_at: "2026-12-20 21:00",
  is_private: false,
  is_owner: false,
  regulation: {
    face_type: "girls",
    progress_mode: "scheduled",
    duration_type: "normal",
  },
  start_at: "2026-12-20 21:00",
  players: [OWNER, player("kiyo"), player("mint"), player("ruri")],
  is_joined: false,
  draw_proposal: false,
  comment:
    "初心者歓迎です！ルールが分からないところは、オープンチャンネルで気軽に聞いてください。\n平日の夜にのんびり進めたいので、命令は期限ぎりぎりでも大丈夫です。",
};

/**
 * 卓情報ページ（/games/:uuid）を丸ごと（サイトヘッダ・卓ヘッダ・中身・画面下のタブバー）。
 * 枠は app/layouts/with-header.tsx と app/routes/games.$gameUuid.tsx と同じ形に組む
 * （どちらもローダーを使うので、ここでは使えない）。
 * コメントの「保存する」は、少し待ってから保存できたことにする（サーバーには送らない）
 */
const GameInfoPage = ({
  game: initialGame,
  user,
  commentError,
  onSaveComment,
  onJoin,
}: {
  game: GameDetail;
  user: HeaderUser | null;
  /** 指定すると、コメントの保存を失敗させてこの文言を出す */
  commentError?: string;
  onSaveComment?: (comment: string) => void;
  onJoin?: () => void;
}) => {
  const [game, setGame] = useState(initialGame);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <MemoryRouter initialEntries={[`/games/${game.game_uuid}`]}>
      <div className="app-frame">
        <div className="sticky top-0 z-30">
          <Header user={user} onLogin={fn()} onHome={fn()} onMyPage={fn()} onLogout={fn()} />
        </div>
        <main className="flex flex-col items-center justify-center pt-0 pb-4">
          <div className="w-full pb-[calc(var(--tab-bar-height)-env(safe-area-inset-bottom))]">
            <div className="sticky top-(--site-header-height,47px) z-[25]">
              <GameHeader numberLabel="#012" title="卓情報" />
            </div>
            <GameInfoView
              game={game}
              loggedIn={user != null}
              onJoin={onJoin}
              onLogin={fn()}
              commentSubmitting={saving}
              commentError={error}
              onSaveComment={(comment) => {
                onSaveComment?.(comment);
                setSaving(true);
                setTimeout(() => {
                  setSaving(false);
                  if (commentError) {
                    setError(commentError);
                  } else {
                    setError(null);
                    setGame((g) => ({ ...g, comment: comment.trim() || null }));
                  }
                }, 600);
              }}
            />
            <GameTabBar
              gameUuid={game.game_uuid}
              ordersEnabled={game.status !== "preparing"}
              maintenanceEnabled={game.is_owner}
            />
          </div>
        </main>
      </div>
    </MemoryRouter>
  );
};

const meta = {
  title: "Pages/GameInfo",
  component: GameInfoPage,
  parameters: { layout: "fullscreen" },
  args: {
    game: RECRUITING,
    user: { name: "kiyo", avatarUrl: null },
    onSaveComment: fn(),
    onJoin: fn(),
  },
} satisfies Meta<typeof GameInfoPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 参加を考えている人が見る（コメントを読み、参加登録フォームが出る） */
export const Recruiting: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/初心者歓迎です！/)).toBeInTheDocument();
    await expect(canvas.queryByRole("button", { name: "編集" })).toBeNull();
  },
};

/** ログインしていない人が見る */
export const LoggedOut: Story = {
  args: { user: null },
};

/** コメントがない卓（卓主以外には、コメントの欄を出さない） */
export const NoComment: Story = {
  args: { game: { ...RECRUITING, comment: null } },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByRole("heading", { name: "コメント" }),
    ).toBeNull();
  },
};

/** 卓主が見る（「編集」でその場で書き直せる） */
export const Owner: Story = {
  args: {
    game: { ...RECRUITING, is_owner: true, is_joined: true },
    user: { name: "あさぎ丸怪郎", avatarUrl: null },
  },
};

/** 卓主がコメントを書き直している途中（入力欄・文字数・ボタンの見た目を見る。保存はしない） */
export const OwnerEditing: Story = {
  args: Owner.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "編集" }));
    const input = canvas.getByRole("textbox", { name: "コメント" });
    await userEvent.type(input, "\nあと 3 人です！");
    // 書き換えたので保存できる
    await expect(canvas.getByRole("button", { name: "保存する" })).toBeEnabled();
  },
};

/** 卓主がコメントを書き直して保存する（保存が終わると編集を閉じ、新しいコメントを出す） */
export const OwnerSaved: Story = {
  args: Owner.args,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "編集" }));
    const input = canvas.getByRole("textbox", { name: "コメント" });
    await userEvent.type(input, "\nあと 3 人です！");
    await userEvent.click(canvas.getByRole("button", { name: "保存する" }));
    await expect(args.onSaveComment).toHaveBeenCalled();
    await expect(await canvas.findByText(/あと 3 人です！/)).toBeInTheDocument();
  },
};

/** 卓主で、コメントをまだ書いていない（「書く」を出す） */
export const OwnerNoComment: Story = {
  args: {
    game: { ...RECRUITING, is_owner: true, is_joined: true, comment: null },
    user: { name: "あさぎ丸怪郎", avatarUrl: null },
  },
};

/** 卓主の保存が失敗した */
export const OwnerSaveFailed: Story = {
  args: {
    ...Owner.args,
    commentError: "保存に失敗しました（repository_error）: database is locked",
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "編集" }));
    await userEvent.type(canvas.getByRole("textbox", { name: "コメント" }), "！");
    await userEvent.click(canvas.getByRole("button", { name: "保存する" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("保存に失敗しました");
  },
};

/** 始まったあとの卓（コメントはそのまま残る。参加登録フォームは出ない） */
export const InProgress: Story = {
  args: {
    game: {
      ...RECRUITING,
      status: "in_progress",
      seasons: ["ready", "1901s"],
      phase_kind: "main",
      is_joined: true,
      players: [
        { ...OWNER, power: "f" },
        player("kiyo", { power: "e" }),
        player("mint", { power: "g" }),
        player("ruri", { power: "i" }),
        player("sora", { power: "a" }),
        player("toki", { power: "r" }),
        player("yuzu", { power: "t" }),
      ],
    },
  },
};
