import type { ReactNode } from "react";
import { Link } from "react-router";
import { GuideCard, Step, Topic } from "~/components/guide/Guide";
import { GuideFigure } from "~/components/guide/GuideFigure";
import { GuidePageHeader } from "~/components/guide/GuidePageHeader";
import { SITE_NAME, shareCardMeta } from "~/lib/site";
import type { Route } from "./+types/rules";

const TITLE = `ルール解説 | ${SITE_NAME}`;

const DESCRIPTION =
  "ボードゲーム「ディプロマシー」のルール解説。地図とユニット、1 年の流れ、命令の種類、支援と撃退、撤退と調整、勝利の条件を説明します";

export function meta({}: Route.MetaArgs) {
  return [
    { title: TITLE },
    { name: "description", content: DESCRIPTION },
    // X・Discord などにリンクを貼ったときのカード
    ...shareCardMeta({
      title: TITLE,
      description: DESCRIPTION,
      path: "/rules",
    }),
  ];
}

/**
 * ディプロマシーそのもののルールの解説（初めて遊ぶ人向け）。
 * このサイト独自の決まりはトップページの「ローカルルール」に、画面の使い方は「操作方法」に任せる
 */
export default function Rules() {
  return (
    <div className="w-full pt-6">
      <GuidePageHeader
        eyebrow="はじめての方へ"
        title="ルール解説"
        lead={
          <>
            ディプロマシーを初めて遊ぶ人のために、基本のルールを説明します。このサイト独自の決まりはトップページの
            <TextLink to="/#local-rules-title">ローカルルール</TextLink>
            を、画面の使い方は
            <TextLink to="/guide">操作方法</TextLink>
            をご覧ください。
          </>
        }
        contents={CONTENTS}
      />

      <GuideCard id="rules-overview" title="どんなゲームか">
        <Topic title="目的">
          <li>
            20 世紀初めのヨーロッパを舞台に、7 人のプレイヤーがそれぞれ 1
            つの大国を受け持ち、領土を奪い合います。
          </li>
          <li>
            地図にある 34 の補給都市のうち、18
            以上を自国のものにしたプレイヤーが単独で勝ちます。
          </li>
        </Topic>
        <Topic title="運の要素がない">
          <li>
            サイコロもカードも使いません。結果を決めるのは、どこにユニットを動かすかと、ほかの国とどう手を組むかだけです。
          </li>
          <li>
            どのユニットも強さは同じなので、1
            国だけではなかなか勝てません。ほかの国と交渉して協力を取り付けることが、このゲームの中心です。
          </li>
        </Topic>
        <Topic title="約束に縛りはない">
          <li>
            交渉で交わした約束を守らせる仕組みはありません。命令は全員が同時に出すので、約束どおりに動くかは、結果が出るまで分かりません。
          </li>
        </Topic>
      </GuideCard>

      <GuideCard id="rules-map" title="地図とユニット">
        <Topic title="地域">
          <li>
            地図は 75 の地域に分かれています。海に面していない
            <Term>内陸</Term>（14）、海に面した<Term>沿岸</Term>（42）、
            <Term>海</Term>（19）の 3 種類です。
          </li>
          <li>1 つの地域には、ユニットを 1 つまでしか置けません。</li>
        </Topic>
        <Topic title="補給都市">
          <li>
            34
            の地域が補給都市です。持っている補給都市の数だけ、ユニットを持てます。
          </li>
          <li>
            はじめから各国が持っている補給都市を<Term>本国</Term>
            の補給都市と呼びます。残りの 12
            はどの国のものでもなく、早い者勝ちです。
          </li>
        </Topic>
        <Topic title="ユニット">
          <li>
            <Term>陸軍</Term>（A）は、内陸と沿岸を動きます。海には入れません。
          </li>
          <li>
            <Term>海軍</Term>
            （F）は、海と沿岸を動きます。内陸には入れません。沿岸から沿岸へは、海岸線がつながっているときだけ動けます。
          </li>
          <li>
            スペイン・ブルガリア・サンクトペテルブルクには海岸が 2
            つあります。ここにいる海軍は、どちらの海岸にいるかで、次に動ける先が変わります。
          </li>
          <li>
            ユニットが動けるのは、隣り合った地域への 1
            マスだけです（海路移動を除く）。
          </li>
        </Topic>
      </GuideCard>

      <GuideCard id="rules-start" title="初期配置">
        <p className="mb-4">
          1901 年春、各国は本国の補給都市に 1
          つずつユニットを置いて始めます。ロシアだけは補給都市とユニットが 4
          つあり、ほかの国は 3 つです。
        </p>
        {/* 狭い画面でも地名を切らずに出せるよう、国名の下に陸軍と海軍を全幅で並べる */}
        <GuideFigure
          src="/images/rules/initial.webp"
          width={660}
          height={600}
          alt="1901 年春の初期配置の地図。7 か国の陸軍と海軍が、それぞれの本国に並んでいる"
          caption="1901 年春の初期配置。このサイトの地図は、地域を四角い区画で表しています。大砲が陸軍、舵輪が海軍、工場の印が補給都市で、色は国ごとに分かれています"
        />
        <dl className="divide-y divide-gray-100 overflow-hidden rounded-lg text-[13px] ring-1 ring-gray-200">
          {INITIAL_UNITS.map(([power, armies, fleets]) => (
            <div key={power} className="px-3 py-2">
              <dt className="font-bold text-gray-900">{power}</dt>
              <dd>
                <UnitLine kind="陸軍" names={armies} />
                <UnitLine kind="海軍" names={fleets} />
              </dd>
            </div>
          ))}
        </dl>
      </GuideCard>

      <GuideCard id="rules-year" title="1 年の流れ">
        <p className="mb-4">1 年は春と秋の 2 つのシーズンでできています。</p>
        <ol className="space-y-3">
          <Step n={1}>
            <Term>春のメインフェイズ</Term>
            ：ほかの国と交渉し、全ユニットへの命令を出します。期限が来ると、全員の命令が同時に解決されます。
          </Step>
          <Step n={2}>
            <Term>春の撤退フェイズ</Term>
            ：攻撃されて元の地域を追い出されたユニットがあれば、退く先を決めます。
          </Step>
          <Step n={3}>
            <Term>秋のメインフェイズ</Term>：春と同じです。
          </Step>
          <Step n={4}>
            <Term>秋の撤退フェイズ</Term>
            ：春と同じです。ここで、補給都市の持ち主が決まります。
          </Step>
          <Step n={5}>
            <Term>調整フェイズ</Term>
            ：補給都市の数に合わせて、ユニットを増やすか減らします。
          </Step>
        </ol>
        <div className="mt-6">
          <Topic title="補給都市の持ち主">
            <li>
              秋の撤退フェイズが終わった時点で、補給都市にユニットを置いている国が、その補給都市の持ち主になります。
            </li>
            <li>春に入っただけでは、持ち主は変わりません。</li>
            <li>
              一度手に入れた補給都市は、そこからユニットを動かしても、ほかの国に秋に取られるまで自国のものです。
            </li>
          </Topic>
        </div>
      </GuideCard>

      <GuideCard id="rules-orders" title="命令の種類">
        <p className="mb-4">
          メインフェイズには、自国のユニットそれぞれに、次のどれか 1
          つの命令を出します。命令の書き方は、このサイトの表示に合わせています（A
          は陸軍、F は海軍）。
        </p>
        <Topic title="維持">
          <li>その場にとどまり、守りを固めます。</li>
          <li>
            例：<Order>A Par 維持</Order>
          </li>
        </Topic>
        <Topic title="移動">
          <li>
            隣の地域へ動きます。ほかの国のユニットがいれば、そこを攻めることになります。
          </li>
          <li>
            例：<Order>A Par → Bur</Order>
          </li>
        </Topic>
        <Topic title="支援">
          <li>
            隣のユニットに力を貸します。支援を受けたユニットは、支援 1
            つにつき強さが 1 増えます。
          </li>
          <li>
            移動するユニットへの支援（移動の支援）と、その場にとどまるユニットへの支援（維持の支援）があります。
          </li>
          <li>
            支援できるのは、支援するユニット自身が移動できる地域への移動か、その地域にいるユニットの維持です。
          </li>
          <li>
            支援を受ける側が、支援の内容と違う命令を出していると、その支援は無効です。
          </li>
          <li>
            例：<Order>A Mar 支援 Par → Bur</Order>、
            <Order>A Mun 支援 Kie 維持</Order>
          </li>
        </Topic>
        <Topic
          title="輸送と海路移動"
          after={
            <GuideFigure
              src="/images/rules/convoy.webp"
              width={220}
              height={180}
              alt="ロンドンの陸軍を、イギリス海峡の海軍がブレストへ運ぶ図"
              caption="上がロンドン、真ん中がイギリス海峡、下がブレストです。輸送と海路移動は点線で描かれます"
            />
          }
        >
          <li>
            海にいる海軍は、陸軍を乗せて運べます（輸送）。運ばれる陸軍は、海路移動の命令を出します。
          </li>
          <li>
            海軍を何隻もつなげれば、遠くの沿岸まで運べます。輸送に使えるのは海にいる海軍だけで、沿岸にいる海軍は輸送できません。
          </li>
          <li>
            例：<Order>F Eng 輸送 Lon → Bre</Order> と{" "}
            <Order>A Lon → Bre（海路）</Order>
          </li>
        </Topic>
      </GuideCard>

      <GuideCard id="rules-resolve" title="命令の解決">
        <Topic title="すべての命令は同時に解決される">
          <li>
            全員の命令は、期限が来た時点で一度に解決されます。先に出した命令が有利になることはありません。
          </li>
        </Topic>
        <Topic title="強さ">
          <li>ユニットの強さは、1 に、有効な支援の数を足したものです。</li>
          <li>
            同じ地域にいくつのユニットが入ろうとしても、入れるのはいちばん強いものだけです。
          </li>
        </Topic>
        <Topic
          title="押し合い"
          after={
            <>
              <GuideFigure
                src="/images/rules/bounce.webp"
                width={280}
                height={220}
                alt="パリとミュンヘンの陸軍が、ブルゴーニュに入ろうとしてぶつかる図"
                caption="押し合い。左上がパリ、その下がブルゴーニュ、左下がマルセイユ、右がミュンヘンです。失敗した命令は薄く描かれます"
              />
              <GuideFigure
                src="/images/rules/support.webp"
                width={280}
                height={220}
                alt="マルセイユの支援を受けたパリの陸軍が、ブルゴーニュに入る図"
                caption="支援あり。マルセイユからの破線が支援です。パリの陸軍だけがブルゴーニュに入れます"
              />
            </>
          }
        >
          <li>
            同じ地域に、同じ強さのユニットが入ろうとすると、どれも入れず、元の地域にとどまります。
          </li>
          <li>
            例：<Order>A Par → Bur</Order> と <Order>A Mun → Bur</Order>
            がぶつかると、どちらも動けず、ブルゴーニュは空いたままです。
          </li>
          <li>
            ここで <Order>A Mar 支援 Par → Bur</Order>{" "}
            を加えると、パリの陸軍は強さ 2 になり、ブルゴーニュに入れます。
          </li>
        </Topic>
        <Topic
          title="撃退"
          after={
            <GuideFigure
              src="/images/rules/dislodge.webp"
              width={280}
              height={220}
              alt="ブルゴーニュにいるドイツの陸軍を、支援を受けたパリの陸軍が撃退する図"
              caption="強さ 2 のパリの陸軍が、ブルゴーニュのドイツ陸軍（強さ 1）を撃退します"
            />
          }
        >
          <li>
            ユニットのいる地域に、それより強い移動が入ってくると、そのユニットは追い出されます（撃退）。撃退されたユニットは、撤退フェイズで退く先を決めます。
          </li>
          <li>
            守る側の強さは、1
            に維持の支援の数を足したものです。移動しようとして失敗したユニットは、維持の支援を受けられず、強さ
            1 で守ります。
          </li>
          <li>強さが同じなら、攻める側は入れず、守る側はそのままです。</li>
        </Topic>
        <Topic
          title="支援のカット"
          after={
            <GuideFigure
              src="/images/rules/cut.webp"
              width={280}
              height={220}
              alt="ピエモンテのイタリア陸軍がマルセイユを攻め、マルセイユの支援がカットされる図"
              caption="下の緑がピエモンテです。マルセイユが攻撃されて支援がカットされ、パリの陸軍は強さ 1 のままなので、ブルゴーニュに入れません"
            />
          }
        >
          <li>
            支援しているユニットが、ほかの国のユニットに攻撃されると、その支援はなくなります（カット）。攻撃が失敗しても、カットは起きます。
          </li>
          <li>
            ただし、支援の行き先の地域からの攻撃では、カットされません（支援しているユニットが撃退された場合を除く）。
          </li>
          <li>
            支援しているユニットが撃退されたときも、その支援はなくなります。
          </li>
        </Topic>
        <Topic title="自国のユニットどうし">
          <li>
            自国のユニットを撃退することはできません。その場に残る自国のユニットがいる地域への移動は、強さに関わらず失敗します（そのユニットが移動して空けば入れます）。
          </li>
          <li>自国のユニットに攻撃されても、支援はカットされません。</li>
          <li>
            ほかの国の移動を支援しても、その移動が支援したユニットの国のユニットを撃退するのなら、その支援は強さに数えません。
          </li>
        </Topic>
        <Topic title="入れ替わりはできない">
          <li>
            隣り合った 2
            つのユニットが、互いの地域へ移動しようとしても、すれ違えません。強いほうが相手を撃退し、強さが同じならどちらも動けません。
          </li>
          <li>海路移動を使えば、入れ替われます。</li>
        </Topic>
        <Topic title="輸送の妨害">
          <li>
            輸送している海軍が撃退されると、輸送は失敗し、陸軍は元の地域にとどまります。
          </li>
        </Topic>
      </GuideCard>

      <GuideCard id="rules-retreat" title="撤退フェイズ">
        <Topic
          title="退く先"
          after={
            <GuideFigure
              src="/images/rules/retreat.webp"
              width={280}
              height={220}
              alt="ブルゴーニュから撃退されたフランスの陸軍が、ピカルディへ退く図"
              caption="ルール（中央）の支援を受けたミュンヘンの陸軍に撃退されたフランス陸軍（×）が、ピカルディ（左上）へ退きます。撤退は二重線の矢印で描かれます"
            />
          }
        >
          <li>
            撃退されたユニットは、隣り合った地域のうち、そのユニットが移動できる空いた地域へ退きます（撤退）。退かずに、その場で解体することもできます。
          </li>
          <li>
            次の地域へは退けません。攻めてきたユニットが元いた地域、ユニットのいる地域、そのシーズンに押し合いが起きて空いたままの地域です。
          </li>
          <li>退ける地域がなければ、そのユニットは解体されます。</li>
          <li>
            2 つ以上のユニットが同じ地域へ退こうとすると、どれも解体されます。
          </li>
        </Topic>
      </GuideCard>

      <GuideCard id="rules-adjust" title="調整フェイズ">
        <Topic title="ユニットの数を合わせる">
          <li>
            秋の終わりに、持っている補給都市の数とユニットの数を比べます。
          </li>
          <li>
            補給都市のほうが多ければ、その差の数までユニットを増やせます（増設）。増設できるのは、自国のものになっている本国の補給都市のうち、ユニットのいない地域だけです。
          </li>
          <li>
            ユニットのほうが多ければ、その差の数だけユニットを選んで解体します。
          </li>
          <li>
            増設では、陸軍か海軍かを選べます。内陸の補給都市には陸軍しか置けません。
          </li>
        </Topic>
      </GuideCard>

      <GuideCard id="rules-end" title="勝利と滅亡">
        <Topic title="単独勝利">
          <li>
            秋の終わりに、18
            以上の補給都市を持っている国があれば、その国の単独勝利でゲームが終わります。
          </li>
        </Topic>
        <Topic title="滅亡">
          <li>
            補給都市をすべて失うと、調整フェイズでユニットもすべて解体され、その国は滅亡します。
          </li>
        </Topic>
        <Topic title="単独勝利以外の終わり方">
          <li>
            誰も 18
            に届かないまま、ゲームを終えることもあります。このサイトでは、卓主が和平終了を宣言すると、次の更新で講和が成立して終わります。詳しくはトップページの
            <TextLink to="/#local-rules-title">ローカルルール</TextLink>
            をご覧ください。
          </li>
        </Topic>
      </GuideCard>

      <GuideCard id="rules-datc" title="判定の細かい決まり（DATC）">
        <Topic title="DATC とは">
          <li>
            DATC（Diplomacy Adjudicator Test
            Cases）は、命令の解決が正しいかを確かめるためのテスト集です。Lucas
            B. Kruijswijk 氏がまとめています。
          </li>
          <li>
            命令の組み合わせと、その解決の結果が 176
            件載っています。ルールブックだけでは解釈が分かれる点も整理されています。
          </li>
          <li>
            遊ぶ前に読む必要はありません。込み入った場面の結果を確かめたいときに使ってください。
          </li>
        </Topic>
        <Topic title="Diplomacy MOE の判定">
          <li>
            Diplomacy MOE の判定プログラムは、DATC v3.4 の 176 件のうち 157
            件でテストし、DATC が推奨する結果になることを確かめています。
          </li>
          <li>
            残りの 19
            件は、書き間違えた命令の救済や、撤退フェイズでは出せない命令などの例なので、テストの対象にしていません。
          </li>
        </Topic>
        <Topic title="解釈が分かれる点の扱い">
          <li>
            輸送のパラドックスは、Szykman ルールで裁定します（
            <DatcLink section="4.A.2">4.A.2</DatcLink>
            ）。具体的には、海路移動する陸軍の攻撃が、その輸送自体の成否を左右して結果が決まらないとき、輸送を失敗とし、陸軍は元の地域にとどまります。陸軍の行き先での支援のカットも起きません。
          </li>
          <li>
            輸送の経路がいくつかあるときは、1
            つでも残っていれば海路移動できます（
            <DatcLink section="4.A.1">4.A.1</DatcLink>）。
          </li>
          <li>
            隣の地域への海路移動は、輸送が失敗しても、陸路の移動には切り替わりません（
            <DatcLink section="4.A.3">4.A.3</DatcLink>）。
          </li>
          <li>
            隣の地域から海路移動で攻めてきたユニットに撃退されたときは、そのユニットが元いた地域へも退けます（
            <DatcLink section="4.A.5">4.A.5</DatcLink>）。
          </li>
          <li>
            調整フェイズで解体するユニットの指定が足りないときは、自国の補給都市から遠いユニットから解体されます（
            <DatcLink section="4.D.8">4.D.8</DatcLink>）。
          </li>
        </Topic>
        <Topic title="原文を読む">
          <li>
            <DatcLink>DATC v3.4（英語）</DatcLink>
            ：例は 6 章、解釈が分かれる点は 4 章にあります。
          </li>
          <li>
            配布元の{" "}
            <NewTabLink href="https://boardgamegeek.com/filepage/274846/datc-diplomacy-adjudicator-test-cases">
              BoardGameGeek
            </NewTabLink>{" "}
            で入手するにはログインが必要なため、同じファイルをこのサイトにも置いています。最新版は配布元で確かめてください。
          </li>
        </Topic>
      </GuideCard>

      <p className="flex justify-center gap-4 pb-4 text-xs">
        <Link
          to="/guide"
          className="text-gray-500 underline underline-offset-2 hover:text-brand"
        >
          操作方法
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
  ["rules-overview", "どんなゲームか"],
  ["rules-map", "地図とユニット"],
  ["rules-start", "初期配置"],
  ["rules-year", "1 年の流れ"],
  ["rules-orders", "命令の種類"],
  ["rules-resolve", "命令の解決"],
  ["rules-retreat", "撤退フェイズ"],
  ["rules-adjust", "調整フェイズ"],
  ["rules-end", "勝利と滅亡"],
  ["rules-datc", "判定の細かい決まり（DATC）"],
] as const;

/** 初期配置（国・陸軍・海軍）。地域名は地図のデータ（boardDefaults.json）の名前に合わせる */
const INITIAL_UNITS: ReadonlyArray<
  readonly [string, readonly string[], readonly string[]]
> = [
  ["オーストリア", ["ウィーン", "ブダペスト"], ["トリエステ"]],
  ["イギリス", ["リヴァプール"], ["ロンドン", "エディンバラ"]],
  ["フランス", ["パリ", "マルセイユ"], ["ブレスト"]],
  ["ドイツ", ["ベルリン", "ミュンヘン"], ["キール"]],
  ["イタリア", ["ローマ", "ヴェネツィア"], ["ナポリ"]],
  [
    "ロシア",
    ["モスクワ", "ワルシャワ"],
    ["セヴァストポリ", "サンクトペテルブルク（南岸）"],
  ],
  ["トルコ", ["コンスタンティノープル", "スミルナ"], ["アンカラ"]],
];

/**
 * 初期配置の 1 行（「陸軍　ウィーン、ブダペスト」）。
 * 地名の途中では折り返さず、地名と地名のあいだでだけ折り返す
 */
const UnitLine = ({
  kind,
  names,
}: {
  kind: "陸軍" | "海軍";
  names: readonly string[];
}) => (
  <p className="flex gap-2">
    <span className="shrink-0 text-gray-500">{kind}</span>
    <span>
      {names.map((name, i) => (
        <span key={name} className="inline-block whitespace-nowrap">
          {name}
          {i < names.length - 1 && "、"}
        </span>
      ))}
    </span>
  </p>
);

/** 箇条書きの中で強調する用語 */
const Term = ({ children }: { children: ReactNode }) => (
  <b className="font-bold text-gray-900">{children}</b>
);

/** 命令の例（"A Par → Bur"）。途中で折り返さない */
const Order = ({ children }: { children: ReactNode }) => (
  <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[12px] whitespace-nowrap text-gray-900">
    {children}
  </code>
);

const TextLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link
    to={to}
    className="font-semibold text-brand underline underline-offset-2"
  >
    {children}
  </Link>
);

/** 新しいタブで開くリンク（サイトの外のページと、public/ に置いた文書） */
const NewTabLink = ({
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
    className="font-semibold text-brand underline underline-offset-2"
  >
    {children}
  </a>
);

/**
 * DATC の原文へのリンク。原文は配布元のファイルを変更せずに置いている（コピーはライセンスで認められている）。
 * 版を上げるときは、サーバーの DATC のテストと、解説の件数も合わせる
 */
const DatcLink = ({
  section,
  children,
}: {
  /** 開く節の番号（"4.A.2" など）。省略すると先頭 */
  section?: string;
  children: ReactNode;
}) => (
  <NewTabLink href={`/docs/DATC_v3_4.html${section ? `#${section}` : ""}`}>
    {children}
  </NewTabLink>
);
