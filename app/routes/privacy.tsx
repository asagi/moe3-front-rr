import type { ReactNode } from "react";
import { Link } from "react-router";
import { SITE_NAME, shareCardMeta } from "~/lib/site";
import type { Route } from "./+types/privacy";

const TITLE = `プライバシーポリシー | ${SITE_NAME}`;

const DESCRIPTION = `${SITE_NAME} での利用者の情報の取り扱い（Cookie、アクセス解析、広告の配信）`;

export function meta({}: Route.MetaArgs) {
  return [
    { title: TITLE },
    { name: "description", content: DESCRIPTION },
    // X・Discord などにリンクを貼ったときのカード
    ...shareCardMeta({
      title: TITLE,
      description: DESCRIPTION,
      path: "/privacy",
    }),
  ];
}

/** 最後に内容を変えた日 */
const UPDATED_AT = "2026 年 12 月 8 日";

/** プライバシーポリシー（AdSense と GA4 を使うので、Cookie と第三者の配信について書く） */
export default function Privacy() {
  return (
    <section aria-labelledby="privacy-title" className="w-full px-4 py-8">
      <div className="mx-auto max-w-160 rounded-xl bg-white px-6 py-7 text-sm leading-relaxed text-gray-700 shadow-sm ring-1 ring-black/5">
        <h2
          id="privacy-title"
          className="mb-6 text-center text-lg font-bold text-gray-900"
        >
          プライバシーポリシー
          <span
            aria-hidden="true"
            className="mx-auto mt-2 block h-1 w-8 rounded-full bg-brand"
          />
        </h2>
        <p>
          {SITE_NAME}
          （以下「当サイト」）は、利用者の情報を以下のとおり取り扱います。
        </p>

        <Item title="取得する情報">
          <ul className="list-disc space-y-1 pl-5 marker:text-brand/50">
            <li>
              Discord アカウントでログインしたときに Discord
              から受け取る、ユーザー ID・ユーザー名・表示名・アバター画像
            </li>
            <li>
              ゲームの中で入力した内容（参加の申請、命令、チャットの発言など）
            </li>
            <li>
              Cookie（ログイン状態を保つためのものと、下に書くアクセス解析・広告配信のためのもの）
            </li>
          </ul>
        </Item>

        <Item title="利用の目的">
          <ul className="list-disc space-y-1 pl-5 marker:text-brand/50">
            <li>ログインと、ゲームの中での名前・アイコンの表示</li>
            <li>ゲームの進行と、対局の記録の公開</li>
            <li>サイトの改善のための利用状況の分析</li>
            <li>広告の配信</li>
          </ul>
          <p className="mt-2">
            チャットの発言や命令は、ゲームの性質上、同じ卓の参加者や、終了後の卓を見る人にも公開されます。
          </p>
        </Item>

        <Item title="アクセス解析（Google アナリティクス）">
          <p>
            当サイトは、Google が提供する Google
            アナリティクスを使っています。Google アナリティクスは Cookie
            を使って利用状況を集めます。集めた情報に個人を特定するものは含まれません。
          </p>
          <p className="mt-2">
            集め方と使われ方は
            <ExternalLink href="https://policies.google.com/technologies/partner-sites?hl=ja">
              Google のサービスを使用するサイトやアプリから収集した情報の Google
              による使用
            </ExternalLink>
            をご覧ください。集められたくない場合は、
            <ExternalLink href="https://tools.google.com/dlpage/gaoptout?hl=ja">
              Google アナリティクス オプトアウト アドオン
            </ExternalLink>
            で止められます。
          </p>
        </Item>

        <Item title="広告の配信（Google AdSense）">
          <p>
            当サイトは、第三者配信の広告サービス Google AdSense
            を使っています。Google などの第三者配信事業者は、Cookie
            を使って、当サイトや他のサイトへのアクセス情報に基づいた広告を出すことがあります。
          </p>
          <p className="mt-2">
            利用者の興味に合わせた広告は、
            <ExternalLink href="https://adssettings.google.com/">
              Google の広告設定
            </ExternalLink>
            で止められます。Google 以外の第三者配信事業者の Cookie は、
            <ExternalLink href="https://www.aboutads.info/choices/">
              www.aboutads.info
            </ExternalLink>
            で止められます。詳しくは
            <ExternalLink href="https://policies.google.com/technologies/ads?hl=ja">
              Google の広告に関するポリシー
            </ExternalLink>
            をご覧ください。
          </p>
        </Item>

        <Item title="第三者への提供">
          <p>
            法令に基づく場合を除き、取得した情報を本人の同意なく第三者に提供しません。
          </p>
        </Item>

        <Item title="お問い合わせ">
          <p>
            このポリシーについてのお問い合わせは、
            <Link
              to="/"
              className="underline underline-offset-2 hover:text-brand"
            >
              トップページ
            </Link>
            の連絡先（X または Discord）からお願いします。
          </p>
        </Item>

        <Item title="変更">
          <p>
            このポリシーは、必要に応じて変更することがあります。変更後の内容は、このページに載せた時点から適用します。
          </p>
        </Item>

        <p className="mt-8 text-right text-xs text-gray-500">
          {UPDATED_AT} 制定
        </p>
      </div>
    </section>
  );
}

/** 項目の小見出しと本文（細い区切り線で分ける） */
const Item = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="mt-6 border-t border-gray-100 pt-4">
    <h3 className="mb-2 flex items-center gap-2 font-bold text-gray-900">
      <span aria-hidden="true" className="h-4 w-1 rounded-full bg-brand" />
      {title}
    </h3>
    {children}
  </div>
);

/** 別のサイトへのリンク（新しいタブで開く） */
const ExternalLink = ({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="mx-0.5 underline underline-offset-2 hover:text-brand"
  >
    {children}
  </a>
);
