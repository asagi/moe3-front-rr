import { adsensePublisherId } from "~/lib/adsense.server";

/**
 * AdSense の ads.txt。中身は環境変数 ADSENSE_CLIENT（pub-…）から組み立てる。
 * 未設定なら 404
 */
export function loader() {
  const publisherId = adsensePublisherId();
  if (!publisherId) {
    return new Response("Not Found", { status: 404 });
  }
  return new Response(
    `google.com, ${publisherId}, DIRECT, f08c47fec0942fa0\n`,
    {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
}
