import type { ReactNode } from "react";
import { Link } from "react-router";

/**
 * トップページの案内（参加方法とローカルルール）。
 * ディプロマシーそのもののルールは知っている人向けに、このサイト独自の決まりだけを書く
 */

/** 参加方法 */
export const JoinGuide = () => (
  <GuideCard id="join-guide-title" title="参加方法">
    <ol className="space-y-3">
      <Step n={1}>Discord アカウントでログインします。</Step>
      <Step n={2}>「稼働中の卓を見る」から、募集中の卓を選びます。</Step>
      <Step n={3}>
        希望国を選んで参加を申請します。申請は取り消せません。鍵付きの卓は、卓主から聞いたキーワードが必要です。
      </Step>
      <Step n={4}>開始日時までに 7 人そろうと始まります。そろわなければ中止です。</Step>
    </ol>
    <p className="mt-5 rounded-lg bg-brand/8 px-4 py-3">
      卓は自分で立てることもできます。マイページの「新しく募集する」から、進行モード・メインフェイズの長さ・開始日時を選んで募集してください。
    </p>
    <p className="mt-4 text-center">
      ディプロマシーのルールは
      <Link to="/rules" className="font-semibold text-brand underline underline-offset-2">
        ルール解説
      </Link>
      を、画面ごとの使い方は
      <Link to="/guide" className="font-semibold text-brand underline underline-offset-2">
        操作方法
      </Link>
      をご覧ください。
    </p>
  </GuideCard>
);

/** ローカルルール */
export const LocalRules = () => (
  <GuideCard id="local-rules-title" title="ローカルルール">
    <Topic title="1 人 1 卓">
      <li>
        参加中の卓が終わる（感想戦に入る）まで、他の卓への参加も、新しい卓の募集もできません。卓主でも、担当国が滅亡していても同じです。
      </li>
    </Topic>
    <Topic title="担当国の決め方">
      <li>
        卓主の希望は必ず通ります。他の参加者は、卓主の希望国を選べません。
      </li>
      <li>参加者の希望は、他の参加者と重ならなければ通ります。</li>
      <li>
        希望を出さなかった人と、希望が重なってくじ引きで外れた人には、誰も希望しなかった国がランダムで割り当てられます（卓主が希望を出さなかった場合も同じです）。
      </li>
    </Topic>
    <Topic
      title="進行"
      before={
        <div className="mb-3 overflow-hidden rounded-lg ring-1 ring-gray-200">
          <table className="w-full text-center text-[13px]">
            <thead>
              <tr className="bg-brand/8 text-brand">
                <th scope="col" className="px-3 py-1.5" />
                <th scope="col" className="px-3 py-1.5 font-bold">
                  標準
                </th>
                <th scope="col" className="px-3 py-1.5 font-bold">
                  短期
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {PHASE_LENGTH_ROWS.map(([label, normal, short]) => (
                <tr key={label}>
                  <th scope="row" className="px-3 py-1.5 text-left font-normal text-gray-500">
                    {label}
                  </th>
                  <td className="px-3 py-1.5 tabular-nums">{normal}</td>
                  <td className="px-3 py-1.5 tabular-nums">{short}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      }
    >
      <li>定時進行の卓は、期限が来ると更新されます。</li>
      <li>
        合意進行の卓は、操作が必要な国の全員が「即時進行」に合意すると、期限前でも更新されます。
      </li>
      <li>
        卓主は、定時進行の卓を途中で合意進行に切り替えられます（元には戻せません）。
      </li>
      <li>
        卓主は、次回更新時刻を変えられます。標準・定時進行の卓では、時刻を変えると、毎日のメインフェイズ終了時刻もその時刻に変わります。
      </li>
    </Topic>
    <Topic title="チャット">
      <li>
        全員が読めるオープンチャンネル、選んだ国とだけ話せるグループチャンネル、自分だけの独り言があります。
      </li>
      <li>撤退・調整フェイズのあいだは、誰も書き込めません。</li>
      <li>開戦前夜と感想戦は、オープンチャンネルだけを使います。</li>
    </Topic>
    <Topic title="無政府">
      <li>上の表の時間だけアクセスがないと、その国は無政府になります。</li>
      <li>
        無政府の国は、撤退・調整フェイズでは操作が必要ない国として扱われます。
      </li>
      <li>
        合意進行の卓では、常に即時進行に合意しているものとして扱われます。
      </li>
      <li>卓主が無政府になると、和平終了が宣言されます。</li>
    </Topic>
    <Topic title="終わり方">
      <li>
        誰かが補給都市を 18
        地域以上占領すると、そのプレイヤーの単独勝利で終わります。
      </li>
      <li>卓主が和平終了を宣言すると、次の更新で講和が成立して終わります。</li>
      <li>
        終わったあとは、フリートークの感想戦です。長さは卓の設定にかかわらず 24
        時間です。
      </li>
    </Topic>
    <Topic title="滅亡した国">
      <li>
        オープンチャンネルに Ghost
        発言ができます（白黒のアイコンで出ます）。密談はできませんが、独り言は使えます。
      </li>
    </Topic>
    <Topic title="卓主の盤面の編集">
      <li>
        参加者の操作ミスや、命令の解決の不具合などで盤面に問題が起きたときは、卓主が最新のメインフェイズに限り、盤面を自由に編集できます。
      </li>
    </Topic>
    <Topic title="禁止事項">
      <li>このサイトにログが残らない形で外交交渉を行うことを禁じます。</li>
    </Topic>
  </GuideCard>
);

/** 卓の長さ（標準・短期）ごとの、フェイズの長さ・無政府になるまでの時間・感想戦の長さ */
const PHASE_LENGTH_ROWS = [
  ["メインフェイズ", "24 時間", "30 分"],
  ["撤退・調整フェイズ", "各 30 分", "各 10 分"],
  ["無政府になるまで", "24 時間", "60 分"],
  ["感想戦", "24 時間", "24 時間"],
] as const;

/** 案内の白い枠（Greeting と同じ見た目）。操作方法のページでも使う */
export const GuideCard = ({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) => (
  <section aria-labelledby={id} className="w-full px-4 pb-8">
    <div className="mx-auto max-w-160 rounded-xl bg-white px-6 py-7 text-sm leading-relaxed text-gray-700 shadow-sm ring-1 ring-black/5">
      <h2 id={id} className="mb-6 text-center text-lg font-bold text-gray-900">
        {title}
        {/* 見出しの下の短いアクセント線 */}
        <span aria-hidden="true" className="mx-auto mt-2 block h-1 w-8 rounded-full bg-brand" />
      </h2>
      {children}
    </div>
  </section>
);

/** ローカルルールの小見出しと箇条書き。操作方法のページでも使う */
export const Topic = ({
  title,
  before,
  after,
  children,
}: {
  title: string;
  /** 箇条書きの前に置くもの（表など） */
  before?: ReactNode;
  /** 箇条書きのあとに置くもの（図など） */
  after?: ReactNode;
  children: ReactNode;
}) => (
  // 小見出しの前に細い区切り線を引いて、項目どうしを分ける（最初の項目は線なし）
  <div className="border-t border-gray-100 pt-4 mt-4 first-of-type:mt-0 first-of-type:border-t-0 first-of-type:pt-0">
    <h3 className="mb-2 flex items-center gap-2 font-bold text-gray-900">
      <span aria-hidden="true" className="h-4 w-1 rounded-full bg-brand" />
      {title}
    </h3>
    {before}
    <ul className="list-disc space-y-1 pl-5 marker:text-brand/50">{children}</ul>
    {after}
  </div>
);

/** 参加方法の 1 ステップ（番号はサイトの色の丸）。操作方法のページでも使う */
export const Step = ({ n, children }: { n: number; children: ReactNode }) => (
  <li className="flex items-start gap-3">
    <span
      aria-hidden="true"
      className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white"
    >
      {n}
    </span>
    <span className="pt-0.5">{children}</span>
  </li>
);
