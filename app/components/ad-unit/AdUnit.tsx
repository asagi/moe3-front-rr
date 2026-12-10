import { useEffect, useRef } from "react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** AdSense の広告ユニットの ID（パブリッシャー ID と広告ユニット ID） */
export type AdUnitIds = { client: string; slot: string };

/**
 * AdSense の広告コード（adsbygoogle.js）。
 * React 19 が SSR の時点で head に移し、同じ src のものは 1 つにまとめてくれる。
 * 審査中で広告ユニットがまだ無いときも、Google がサイトを確認できるようにこれだけは出す
 */
export const AdSenseScript = ({ client }: { client: string }) => (
  <script
    async
    src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`}
    crossOrigin="anonymous"
  />
);

/**
 * AdSense のディスプレイ広告（レスポンシブ）。
 * 読み込み前から高さを確保して、広告が出たときに下の内容が押し下げられないようにする。
 * 広告が来なかったときは枠ごと隠す
 */
export const AdUnit = ({ client, slot }: AdUnitIds) => {
  const insRef = useRef<HTMLModElement>(null);

  useEffect(() => {
    const ins = insRef.current;
    // 同じ枠に 2 回入れようとするとエラーになる（開発中は effect が 2 回走る）ので、
    // まだ AdSense が手を付けていない枠のときだけ頼む
    if (!ins || ins.dataset.adsbygoogleStatus) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // 広告ブロッカーなどで失敗しても、ページはそのまま出す
    }
  }, []);

  return (
    <aside
      aria-label="広告"
      className="w-full px-4 pb-8 has-[ins[data-ad-status=unfilled]]:hidden"
    >
      <AdSenseScript client={client} />
      <div className="mx-auto max-w-160">
        <p className="mb-1 text-center text-xs text-gray-400">広告</p>
        {/* 広告の高さが決まるまでは 250px を確保しておく */}
        <div className="min-h-[250px] has-[ins[data-ad-status]]:min-h-0">
          <ins
            ref={insRef}
            className="adsbygoogle"
            style={{ display: "block" }}
            data-ad-client={client}
            data-ad-slot={slot}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      </div>
    </aside>
  );
};
