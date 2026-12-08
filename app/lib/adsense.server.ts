/**
 * AdSense のパブリッシャー ID（pub-…）。環境変数 ADSENSE_CLIENT から読む。
 * 管理画面の「アカウント情報」に出る pub-… でも、広告コードに出る ca-pub-… でも受け付ける。
 * 未設定なら null
 */
export const adsensePublisherId = (): string | null => {
  const value = process.env.ADSENSE_CLIENT?.trim();
  if (!value) return null;
  return value.replace(/^ca-/, "");
};
