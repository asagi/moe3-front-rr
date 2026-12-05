import { Contact } from "~/components/contact/Contact";
import { DiscordLogo } from "~/components/discord-login-button/DiscordLoginButton";

/** タイトル（地図に重ねる箱）と同じ書体。トップページで Google Fonts から読み込む */
const TITLE_FONT = '"Playfair Display", "Times New Roman", serif';

/** トップページの歓迎メッセージと連絡先（ディプロマシーを紹介する引用文は、地図に重ねるタイトルに出す） */
export const Greeting = () => (
  <section aria-labelledby="greeting-title" className="w-full px-4 py-8">
    <div className="mx-auto max-w-160 rounded-xl bg-white px-6 py-7 text-center shadow-sm ring-1 ring-black/5">
      <h2 id="greeting-title" className="text-lg font-bold text-gray-900">
        <span style={{ fontFamily: TITLE_FONT }}>Diplomacy MOE</span> へようこそ
      </h2>
      {/* ログインには Discord の identify スコープ（ユーザー名とアイコン）だけを使う */}
      <div className="mt-5 flex items-start gap-3 rounded-lg bg-brand/8 px-4 py-3 text-left text-sm leading-relaxed text-gray-600">
        <DiscordLogo className="mt-0.5 size-5 shrink-0 text-brand" />
        <p>
          {"参加するためには Discord アカウントでのログインが必要ですが、" +
            "アカウント情報は名前とアバターを取得する以外には使用されません。" +
            "ゲーム自体はこのサイト内で完結します。"}
        </p>
      </div>
      {/* 連絡先も枠の中に入れる。区切り線は引かず、余白だけで分ける */}
      <div className="mt-6">
        <Contact />
      </div>
    </div>
  </section>
);
