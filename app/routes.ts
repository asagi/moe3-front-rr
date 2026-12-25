import {
  type RouteConfig,
  layout,
  index,
  route,
} from "@react-router/dev/routes";

export default [
  layout("layouts/with-header.tsx", [
    index("routes/home.tsx"),
    route("mypage", "routes/mypage.tsx"),
    route("games", "routes/games.tsx"),
    route("games/new", "routes/games.new.tsx"),
    route("games/closed", "routes/games.closed.tsx"),
    route("guide", "routes/guide.tsx"),
    route("rules", "routes/rules.tsx"),
    route("privacy", "routes/privacy.tsx"),
    // 卓内のページ（卓ヘッダと画面下のタブバーを共通で出す）
    route("games/:gameUuid", "routes/games.$gameUuid.tsx", [
      index("routes/games.$gameUuid._index.tsx"),
      // 卓一覧から開いたときの入口（卓の状態に合わせたページに移す）
      route("enter", "routes/games.$gameUuid.enter.ts"),
      route("calendar", "routes/games.$gameUuid.calendar.tsx"),
      route("chat", "routes/games.$gameUuid.chat._index.tsx"),
      route("chat/:channelId", "routes/games.$gameUuid.chat.$channelId.tsx"),
      route("orders", "routes/games.$gameUuid.orders.tsx"),
      route("maintenance", "routes/games.$gameUuid.maintenance.tsx"),
      // 命令の確定の履歴（管理者モードの管理者だけ）
      route("order-log", "routes/games.$gameUuid.order-log.tsx"),
    ]),
  ]),
  // AdSense の ads.txt（環境変数 ADSENSE_CLIENT から組み立てる）
  route("ads.txt", "routes/ads.txt.ts"),
  // サイトマップ（終了した卓のページも載せる）
  route("sitemap.xml", "routes/sitemap.xml.ts"),
  route("auth/discord", "routes/auth.discord.ts"),
  route("auth/discord/callback", "routes/auth.discord.callback.ts"),
  route("auth/logout", "routes/auth.logout.ts"),
  route("admin-mode", "routes/admin-mode.ts"),
  route("admin-impersonate", "routes/admin-impersonate.ts"),
  // 卓のメッセージの SSE（API から中継する）
  route("api/games/:gameUuid/stream", "routes/api.games.$gameUuid.stream.ts"),
  // チャットの既読の位置（API へ中継する）
  route(
    "api/games/:gameUuid/read-state",
    "routes/api.games.$gameUuid.read-state.ts",
  ),
  // チャット画面の地図に出す、シーズンの盤面と結果
  route(
    "api/games/:gameUuid/board-panel",
    "routes/api.games.$gameUuid.board-panel.ts",
  ),
] satisfies RouteConfig;
