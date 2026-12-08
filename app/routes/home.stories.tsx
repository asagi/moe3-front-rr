import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";

import { expect, fn, userEvent, within } from "storybook/test";

import { Header, type HeaderUser } from "~/components/header/Header";
import { HomeView } from "./home";

/**
 * トップページを丸ごと（サイトヘッダ・地図とタイトル・歓迎メッセージ・入口のボタン・お問い合わせ）。
 * サイトヘッダの枠は app/layouts/with-header.tsx と同じ形に組む（レイアウトはローダーを使うので、ここでは使えない）
 */
const HomePage = ({ user }: { user: HeaderUser | null }) => (
  <MemoryRouter>
    <div className="app-frame">
      <div className="sticky top-0 z-30">
        <Header user={user} onLogin={fn()} onHome={fn()} onMyPage={fn()} onLogout={fn()} />
      </div>
      <main className="flex flex-col items-center justify-center pt-0 pb-4">
        <HomeView ad={null} />
      </main>
    </div>
  </MemoryRouter>
);

const meta = {
  title: "Pages/Home",
  component: HomePage,
  parameters: { layout: "fullscreen" },
  args: { user: null },
} satisfies Meta<typeof HomePage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** ログインしていない（最初の表示。地図にタイトルを重ねる） */
export const LoggedOut: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // 引用文は、地図に重ねたタイトルの箱の中に出す
    await expect(canvas.getByText("あなたは、誰を信じる？")).toBeInTheDocument();
    await expect(canvas.getByRole("heading", { name: "Diplomacy MOE へようこそ" })).toBeInTheDocument();
    await expect(canvas.getByText(/参加するためには Discord アカウントでのログインが必要/)).toBeInTheDocument();
    await expect(canvas.getByRole("link", { name: /稼働中の卓を見る/ })).toHaveAttribute("href", "/games");
    await expect(canvas.getByRole("link", { name: /終了した卓を見る/ })).toHaveAttribute("href", "/games/closed");
  },
};

/** タイトルを閉じたあと（地図の地域を押せる） */
export const TitleClosed: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "タイトルを閉じる" }));
  },
};

/** ログインしている */
export const LoggedIn: Story = {
  args: { user: { name: "asagi", avatarUrl: null } },
};
