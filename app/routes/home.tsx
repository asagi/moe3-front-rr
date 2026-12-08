import { useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/home";
import { AdUnit, type AdUnitIds } from "~/components/ad-unit/AdUnit";
import { adsensePublisherId } from "~/lib/adsense.server";
import { BoardWithInfo } from "~/components/board/BoardWithInfo";
import { Greeting } from "~/components/greeting/Greeting";
import { JoinGuide, LocalRules } from "~/components/guide/Guide";
import { TitleOverlay } from "~/components/title-overlay/TitleOverlay";
import { SITE_DESCRIPTION, SITE_NAME, shareCardMeta } from "~/lib/site";

/** タイトルの書体（Playfair Display）。トップページでだけ使う */
export const links: Route.LinksFunction = () => [
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&display=swap",
  },
];

export function meta({}: Route.MetaArgs) {
  return [
    { title: SITE_NAME },
    { name: "description", content: SITE_DESCRIPTION },
    // X・Discord などにリンクを貼ったときのカード
    ...shareCardMeta({ title: SITE_NAME, path: "/" }),
  ];
}

/** Greeting の下の広告の ID。どちらかの環境変数が空なら広告を出さない */
export function loader() {
  const publisherId = adsensePublisherId();
  const slot = process.env.ADSENSE_HOME_SLOT?.trim();
  // 広告コードの data-ad-client には ca- を付けた形で渡す
  const ad: AdUnitIds | null =
    publisherId && slot ? { client: `ca-${publisherId}`, slot } : null;
  return { ad };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return <HomeView ad={loaderData.ad} />;
}

/** トップページの中身（Storybook からは loader なしで使う） */
export function HomeView({ ad }: { ad: AdUnitIds | null }) {
  // タイトルは開くたびに出す（閉じたことは覚えない）
  const [titleOpen, setTitleOpen] = useState(true);
  return (
    <>
      {/* 初期配置の地図。地域を押すと、その情報を地図の下に重ねて出す。
          最初はタイトルを重ね、閉じると地域を押せるようになる */}
      <div className="relative w-full max-w-165">
        <BoardWithInfo />
        {titleOpen && <TitleOverlay onClose={() => setTitleOpen(false)} />}
      </div>
      {/* いちばんの入口なので、地図のすぐ下に置き、サイトの色で塗りつぶして目立たせる */}
      <div className="w-full px-4 pt-6 text-center">
        <Link
          to="/games"
          className="inline-flex w-full max-w-80 items-center justify-center gap-2 rounded-full bg-brand px-6 py-4 text-base leading-none font-bold text-white shadow-md transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          稼働中の卓を見る
          <span aria-hidden="true">→</span>
        </Link>
        {/* 終わった卓は二番目の入口。大きさは稼働中の卓と揃え、白地にサイトの色の枠と文字で区別する */}
        <Link
          to="/games/closed"
          className="mt-3 inline-flex w-full max-w-80 items-center justify-center gap-2 rounded-full border-2 border-brand bg-white px-6 py-3.5 text-base leading-none font-bold text-brand shadow-md transition-colors hover:bg-brand hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          終了した卓を見る
          <span aria-hidden="true">→</span>
        </Link>
      </div>
      {/* 歓迎メッセージ（ログインの説明と連絡先を含む） */}
      <Greeting />
      {ad && <AdUnit {...ad} />}
      {/* 参加方法とローカルルール（ディプロマシーのルール自体は知っている人向け） */}
      <JoinGuide />
      <LocalRules />
      <p className="pb-4 text-center text-xs">
        <Link
          to="/privacy"
          className="text-gray-500 underline underline-offset-2 hover:text-brand"
        >
          プライバシーポリシー
        </Link>
      </p>
    </>
  );
}
