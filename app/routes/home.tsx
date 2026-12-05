import { useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/home";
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

export default function Home() {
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
      {/* 参加方法とローカルルール（ディプロマシーのルール自体は知っている人向け） */}
      <JoinGuide />
      <LocalRules />
    </>
  );
}
