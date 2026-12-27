import type { ReactNode } from "react";
import { Link } from "react-router";
import { GuideCard, Step, Topic } from "~/components/guide/Guide";
import { GuideFigure } from "~/components/guide/GuideFigure";
import { GuidePageHeader } from "~/components/guide/GuidePageHeader";
import { SITE_NAME, shareCardMeta } from "~/lib/site";
import type { Route } from "./+types/guide";

const TITLE = `操作方法 | ${SITE_NAME}`;

const DESCRIPTION = `${SITE_NAME} の使い方。卓への参加と募集、チャットでの外交、命令の出し方、卓主の操作を画面ごとに説明します`;

export function meta({}: Route.MetaArgs) {
  return [
    { title: TITLE },
    { name: "description", content: DESCRIPTION },
    // X・Discord などにリンクを貼ったときのカード
    ...shareCardMeta({
      title: TITLE,
      description: DESCRIPTION,
      path: "/guide",
    }),
  ];
}

/**
 * 操作方法（画面ごとの使い方）。
 * ディプロマシーそのもののルールと、このサイト独自の決まりは、トップページの「ローカルルール」に任せる
 */
export default function Guide() {
  return (
    <div className="w-full pt-6">
      <GuidePageHeader
        eyebrow="サイトの使い方"
        title="操作方法"
        lead={
          <>
            {SITE_NAME}{" "}
            の画面の使い方を説明します。ディプロマシーそのもののルールは
            <TextLink to="/rules">ルール解説</TextLink>
            を、このサイト独自の決まりはトップページの
            <TextLink to="/#local-rules-title">ローカルルール</TextLink>
            をご覧ください。
          </>
        }
        contents={CONTENTS}
      />

      <GuideCard id="guide-login" title="ログインとマイページ">
        <Topic title="ログイン">
          <li>
            画面右上の「ログイン」から、Discord
            アカウントでログインします。卓を見るだけならログインは要りません。
          </li>
          <li>
            Discord
            から受け取るのは、名前とアバターだけです。ゲームはこのサイトの中で完結します。
          </li>
        </Topic>
        <Topic title="マイページ">
          <li>
            ログインすると、右上に自分のアイコンが出ます。押して「マイページ」を開きます。
          </li>
          <li>
            マイページには、参加中の卓・募集中の卓・過去に参加した卓が並びます。卓を押すと、その卓のいまの状態に合った画面が開きます。
          </li>
        </Topic>
      </GuideCard>

      <GuideCard id="guide-join" title="卓に参加する">
        <ol className="space-y-3">
          <Step n={1}>
            トップページの「稼働中の卓を見る」を押し、「募集中」に並ぶ卓を選びます。
          </Step>
          <Step n={2}>
            卓情報のページで、卓主・コメント・レギュレーション（進行モード、メインフェイズの長さ、開始日時など）・参加者を確かめます。
          </Step>
          <Step n={3}>
            ページ下の「参加登録フォーム」で希望国を選びます。どこでもよければ「希望なし」のままにします。卓主の希望国は選べません。
          </Step>
          <Step n={4}>
            鍵付きの卓では、卓主から聞いたキーワード（半角英数字）を「鍵」の欄に入れます。
          </Step>
          <Step n={5}>
            「参加を申請する」を押し、確認の画面で「申請する」を押します。
          </Step>
        </ol>
        <GuideFigure
          src="/images/guide/games.webp"
          width={375}
          height={480}
          maxWidth={300}
          alt="稼働中の卓の一覧。募集中の卓と進行中の卓が並んでいる"
          caption="稼働中の卓の一覧。「募集中」の卓を選びます"
        />
        <GuideFigure
          src="/images/guide/join-form.webp"
          width={343}
          height={431}
          maxWidth={300}
          alt="卓情報のページの参加登録フォーム。希望国の選択肢と「参加を申請する」ボタン"
          caption="卓情報のページの下にある参加登録フォーム"
        />
        <Note>
          申請はあとから取り消せません。開始日時までに 7
          人そろうと卓が始まり、担当国が決まります。
        </Note>
      </GuideCard>

      <GuideCard id="guide-create" title="卓を立てる">
        <ol className="space-y-3">
          <Step n={1}>マイページの「新しく募集する」を押します。</Step>
          <Step n={2}>募集の内容を選び、「確認へ進む」を押します。</Step>
          <Step n={3}>
            内容を確かめて「この内容で作成する」を押すと、募集が始まります。
          </Step>
        </ol>
        <GuideFigure
          src="/images/guide/create-form.webp"
          width={375}
          height={615}
          maxWidth={300}
          alt="新規卓作成の画面。フェイスタイプと希望国を選ぶ欄"
          caption="新規卓作成の画面（上の部分）"
        />
        <div className="mt-6">
          <Topic title="選べる項目">
            <li>
              <Term>フェイスタイプ</Term>
              ：国を表す画像の種類です。「娘」か「旗」から選びます。
            </li>
            <li>
              <Term>希望国</Term>
              ：卓主の希望は必ず通ります。
            </li>
            <li>
              <Term>進行モード</Term>
              ：期限が来ると進む「定時進行」か、全員が合意すると期限前でも進む「合意進行」です。
            </li>
            <li>
              <Term>メインフェイズの長さ</Term>
              ：「標準」（24 時間）か「短期」（30 分）です。
            </li>
            <li>
              <Term>開始日時</Term>
              ：この時刻までに 7 人そろわなければ、卓は中止になります。
            </li>
            <li>
              <Term>鍵</Term>
              ：付けると、キーワードを知っている人だけが参加できます。
            </li>
            <li>
              <Term>コメント</Term>
              ：「初心者歓迎」など、募集情報に出す一言です。卓を作ったあとも、卓情報のページの「編集」で書き直せます。
            </li>
          </Topic>
        </div>
      </GuideCard>

      <GuideCard id="guide-screens" title="卓の中の画面">
        <Topic
          title="画面下のメニュー"
          after={
            <GuideFigure
              src="/images/guide/chat-list.webp"
              width={375}
              height={620}
              maxWidth={300}
              alt="卓の中の画面。上にシーズンを移るボタン、下にカレンダー・チャット・命令・卓情報・卓の管理のメニューが並ぶ"
              caption="上がシーズンを移るボタン、下がメニュー。チャットのアイコンの赤い点は未読の印です"
            />
          }
        >
          <li>
            <Term>カレンダー</Term>
            ：開戦前夜から今までのシーズンが並びます。選ぶと、そのシーズンのチャットを開きます。
          </li>
          <li>
            <Term>チャット</Term>
            ：外交の画面です。未読の発言があると印が付きます。
          </li>
          <li>
            <Term>命令</Term>
            ：命令を出す画面です。卓が始まると使えます。
          </li>
          <li>
            <Term>卓情報</Term>
            ：募集の内容と参加者です。
          </li>
          <li>
            <Term>卓の管理</Term>
            ：卓主だけが使えます（下の「卓主の操作」を参照）。
          </li>
        </Topic>
        <Topic
          title="シーズンの切り替え"
          after={
            <GuideFigure
              src="/images/guide/calendar.webp"
              width={375}
              height={330}
              maxWidth={300}
              alt="カレンダー。開戦前夜、1901 年の春と秋、1902 年の春が並び、1902 年春に「現在」の印が付いている"
              caption="カレンダー。押したシーズンのチャットが開きます"
            />
          }
        >
          <li>
            チャットと命令の画面では、タイトルの左右のボタンでシーズンを移れます。外側から順に「開戦前夜・最新のシーズン」「1
            シーズン前・後」です。
          </li>
          <li>
            いちばん内側のボタンは、同じシーズンの外交（チャット）と命令を交互にたどります。
          </li>
          <li>
            フェイズが進むと、画面は自動で切り替わります。メインフェイズが始まると外交の画面に、撤退・調整フェイズになると命令の画面に移ります。
          </li>
        </Topic>
      </GuideCard>

      <GuideCard id="guide-chat" title="チャット（外交）">
        <Topic title="チャンネル">
          <li>
            メインフェイズには、チャンネルの一覧が出ます。全員が読めるオープンチャンネル、選んだ国とだけ話せるグループチャンネル、自分だけの独り言があります。
          </li>
          <li>開戦前夜と感想戦は、オープンチャンネルだけです。</li>
          <li>
            撤退・調整フェイズのあいだは、どのチャンネルにも書き込めません。
          </li>
        </Topic>
        <Topic
          title="グループチャンネルを作る"
          after={
            <GuideFigure
              src="/images/guide/new-channel.webp"
              width={343}
              height={248}
              maxWidth={300}
              alt="グループチャンネルのメンバーを選ぶ画面。イギリスとドイツを選んでいる"
              caption="話したい国を選んで「作成」を押します"
            />
          }
        >
          <li>
            一覧の「＋
            新しいグループチャンネル」を押し、話したい国を選んで「作成」を押します。
          </li>
          <li>
            同じ顔ぶれのチャンネルがすでにあれば、そのチャンネルが開きます。
          </li>
        </Topic>
        <Topic
          title="発言する"
          after={
            <>
              <GuideFigure
                src="/images/guide/open-channel.webp"
                width={375}
                height={812}
                maxWidth={280}
                alt="オープンチャンネルの画面。「ここから未読」の線の下に新しい発言が並び、画面下に発言の入力欄がある"
                caption="オープンチャンネル。自分の密談と独り言も、時刻の順に混ざって出ます"
              />
              <GuideFigure
                src="/images/guide/open-confirm.webp"
                width={375}
                height={270}
                maxWidth={300}
                alt="オープンチャンネルに発言する前の確認。「全員に公開されますが、よろしいですか？」"
                caption="オープンチャンネルでは、送る前に確認が出ます"
              />
            </>
          }
        >
          <li>
            画面下の欄に書いて、送信ボタンを押します。パソコンでは Ctrl + Enter
            でも送れます。1 回に 2000 文字まで書けます。
          </li>
          <li>
            オープンチャンネルでは、全員に公開してよいかを確かめてから送ります。
          </li>
          <li>まだ読んでいない発言の手前には「ここから未読」の線が出ます。</li>
        </Topic>
        <Topic title="地図を見る">
          <li>
            チャットの画面の地図のボタンを押すと、直前のシーズンの結果の地図が出ます。交渉しながら盤面を確かめられます。
          </li>
        </Topic>
      </GuideCard>

      <GuideCard id="guide-orders" title="命令を出す">
        <Topic
          title="命令を選ぶ"
          after={
            <>
              <GuideFigure
                src="/images/guide/order-form.webp"
                width={351}
                height={491}
                maxWidth={300}
                alt="自軍ユニットへの命令の一覧。ピカルディの陸軍の命令を支援に変え、支援するユニットと支援の内容を選んでいる。変えた行には「未確定」の印"
                caption="「変更」で開いた欄で、命令の種類と行き先を選びます"
              />
              <GuideFigure
                src="/images/guide/order-map.webp"
                width={351}
                height={320}
                maxWidth={300}
                alt="命令の画面の地図。マルセイユからブルゴーニュへの移動の矢印と、ピカルディからの支援の破線が描かれている"
                caption="選んだ命令は、確定の前から地図に矢印で描かれます"
              />
            </>
          }
        >
          <li>
            「自軍ユニットへの命令」に、ユニットごとの今の命令が並びます。変えたいユニットの「変更」を押します。
          </li>
          <li>
            地図でユニットのいる地域を押し、出てきたカードの「命令を変更」を押しても同じです。
          </li>
          <li>
            命令の種類（維持・移動・海路移動・支援・輸送）を選び、移動先や対象を選びます。支援では「支援するユニット」と「支援の内容」（その場で維持か、どこへの移動か）を選びます。
          </li>
          <li>
            選んだ命令は地図に矢印で描かれます。変えた行には「未確定」の印が付きます。
          </li>
        </Topic>
        <Topic title="命令を確定する">
          <li>
            命令を選び終えたら「更新」を押し、確認で「確定する」を押します。
            <strong className="font-bold text-gray-900">
              「更新」を押すまで、命令はサーバーに送られません。
            </strong>
          </li>
          <li>期限までは、何度でも変えて確定し直せます。</li>
          <li>
            「キャンセル」を押すと、確定していない変更をすべて捨てて、確定済みの命令に戻ります。
          </li>
          <li>
            確定していない変更があるまま画面を離れようとすると、確認が出ます。
          </li>
        </Topic>
        <Topic
          title="撤退フェイズ"
          after={
            <GuideFigure
              src="/images/guide/order-retreat.webp"
              width={351}
              height={250}
              maxWidth={300}
              alt="敗退したユニットへの命令。撤退を選び、撤退先を選ぶ欄が出ている"
              caption="撤退か解体かを選び、撤退先を選びます"
            />
          }
        >
          <li>
            敗退したユニットには、地図で ×
            が付きます。「敗退したユニットへの命令」で、撤退先を選ぶか解体します。
          </li>
        </Topic>
        <Topic
          title="調整フェイズ"
          after={
            <GuideFigure
              src="/images/guide/order-build.webp"
              width={351}
              height={185}
              maxWidth={300}
              alt="増設命令の欄。2 つまで増設でき、ブレストとマルセイユに陸軍を置こうとしている"
              caption="増設命令。何個まで増設できるかが見出しに出ます"
            />
          }
        >
          <li>
            増設できるときは「＋
            増設を追加」で、増設する場所とユニットの種類を選びます。空いている本国の補給都市に置けます。
          </li>
          <li>
            解体しなければならないときは、解体するユニットを選びます。解体する数は減らせません。
          </li>
        </Topic>
        <Topic title="合意進行の卓">
          <li>
            「即時進行」をオンにして「更新」を押すと、即時進行に合意したことになります。操作が必要な国の全員が合意すると、期限前でも次へ進みます。
          </li>
        </Topic>
        <Topic
          title="各国の状況と結果"
          after={
            <GuideFigure
              src="/images/guide/power-status.webp"
              width={351}
              height={408}
              maxWidth={300}
              alt="各国の状況の表。国ごとに不在時間・補給都市・陸軍・海軍の数が並ぶ"
              caption="各国の状況の表"
            />
          }
        >
          <li>
            命令の画面の表で、各国の補給都市・陸軍・海軍の数と、最後にアクセスしてからの時間（不在時間）が分かります。無政府の国は赤、滅亡した国は灰色で出ます。
          </li>
          <li>
            命令が解決されると、全軍の命令と成否が「全軍の行軍命令結果」などに出ます。
          </li>
        </Topic>
      </GuideCard>

      <GuideCard id="guide-log" title="過去のシーズンと終わった卓を見る">
        <Topic
          title="ログビューアー"
          after={
            <>
              <GuideFigure
                src="/images/guide/log-viewer.webp"
                width={375}
                height={490}
                maxWidth={300}
                alt="ログビューアーで視点のメニューを開いたところ。国の画像が並び、ドイツが選ばれている"
                caption="目のアイコンで視点を選びます"
              />
              <GuideFigure
                src="/images/guide/log-viewer-pov.webp"
                width={375}
                height={439}
                maxWidth={300}
                alt="ドイツの視点のログ。ドイツの発言と独り言は右に寄り、ドイツが関わっていないフランスとロシアの密談は本文が「……」になっている"
                caption="ドイツの視点。関わっていない密談は本文が伏せられます"
              />
            </>
          }
        >
          <li>
            終わったシーズンや、参加していない卓のチャットは、ログビューアーで読めます。終わった卓は、トップページの「終了した卓を見る」から開けます。
          </li>
          <li>
            「視点」で国を選ぶと、その国が進行中に見ていたとおりに表示し、その国から見えていた外交を追えます。その国の発言は右に寄り、関わっていない密談は宛先だけで本文が伏せられます。参加中の卓では、最初から自国の視点になっています。
          </li>
          <li>
            「フィルタ」で、出す発言の種類や国を絞れます。国のスイッチを OR
            にすると選んだ国のどれかの発言を、AND
            にすると選んだ国が全員関わる発言（発言者か宛先）だけを出します。
          </li>
        </Topic>
      </GuideCard>

      <GuideCard id="guide-owner" title="卓主の操作">
        <p className="mb-4">
          画面下のメニューの「卓の管理」で、次の操作ができます。開戦前夜・メインフェイズ・感想戦のあいだだけ使えます。変更はシステムメッセージで全員に知らされます。
        </p>
        <GuideFigure
          src="/images/guide/owner.webp"
          width={375}
          height={690}
          maxWidth={300}
          alt="卓の管理の画面。次回更新時刻、和平終了、進行モードの欄が並ぶ"
          caption="卓の管理の画面"
        />
        <Topic title="時刻の変更">
          <li>
            開戦前夜は開始日時を、メインフェイズは次回更新時刻を、感想戦は卓を閉じる時刻を変えられます。延長も前倒しもできます。
          </li>
          <li>
            指定できるのは、今から 30
            分より後の時刻です。確定の前に、変更後の時刻と、その次のメインフェイズの時刻を確かめられます。
          </li>
        </Topic>
        <Topic title="和平終了">
          <li>
            「講和を宣言する」を押すと、次の更新で講和が成立して終わります。更新の前なら「講和を撤回する」で取り消せます。
          </li>
        </Topic>
        <Topic title="進行モードの切り替え">
          <li>
            「合意進行に切り替える」で、定時進行の卓を合意進行にできます。元には戻せません。
          </li>
        </Topic>
        <Topic title="盤面の編集">
          <li>
            操作ミスや不具合で盤面に問題が起きたときは、最新のメインフェイズに限り、地図の地域を押してユニットと占領国を直せます。
          </li>
        </Topic>
      </GuideCard>

      <p className="flex justify-center gap-4 pb-4 text-xs">
        <Link
          to="/rules"
          className="text-gray-500 underline underline-offset-2 hover:text-brand"
        >
          ルール解説
        </Link>
        <Link
          to="/"
          className="text-gray-500 underline underline-offset-2 hover:text-brand"
        >
          トップページへ戻る
        </Link>
      </p>
    </div>
  );
}

/** ページ上の目次（カードの id と見出し） */
const CONTENTS = [
  ["guide-login", "ログインとマイページ"],
  ["guide-join", "卓に参加する"],
  ["guide-create", "卓を立てる"],
  ["guide-screens", "卓の中の画面"],
  ["guide-chat", "チャット（外交）"],
  ["guide-orders", "命令を出す"],
  ["guide-log", "過去のシーズンと終わった卓"],
  ["guide-owner", "卓主の操作"],
] as const;

/** 箇条書きの先頭に置く、項目の名前 */
const Term = ({ children }: { children: ReactNode }) => (
  <b className="font-bold text-gray-900">{children}</b>
);

/** 手順のあとに添える注意（参加方法の「卓は自分で立てることも」と同じ見た目） */
const Note = ({ children }: { children: ReactNode }) => (
  <p className="mt-5 rounded-lg bg-brand/8 px-4 py-3">{children}</p>
);

const TextLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link
    to={to}
    className="font-semibold text-brand underline underline-offset-2"
  >
    {children}
  </Link>
);
