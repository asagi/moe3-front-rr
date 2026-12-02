import { describe, expect, it } from "vitest";
import { type SeasonNavInput, buildSeasonNav } from "~/lib/season-nav";

const G = "g1";
const seasons = ["ready", "1901s", "1901f", "1902s", "1902f"];
const OPEN = `/games/${G}/chat/open`;

const nav = (o: Partial<SeasonNavInput> & Pick<SeasonNavInput, "kind" | "season">) =>
  buildSeasonNav({
    gameUuid: G,
    seasons,
    pathname: o.kind === "orders" ? `/games/${G}/orders` : `/games/${G}/chat/efg`,
    search: "",
    ordersEnabled: true,
    latestIsOrders: false,
    latestChatPath: OPEN,
    ...o,
  });

describe("buildSeasonNav", () => {
  it("外交（1901 年秋）", () => {
    expect(nav({ kind: "chat", season: "1901f", search: "?season=1901f" })).toEqual({
      first: `/games/${G}/chat/efg?season=ready`,
      prev: `/games/${G}/chat/efg?season=1901s`,
      prevStep: `/games/${G}/orders?season=1901s`,
      nextStep: `/games/${G}/orders?season=1901f`,
      // 1 つ後（1902 年春）は最新ではないので押せる
      next: `/games/${G}/chat/efg?season=1902s`,
      // 最新のシーズンへは、同じチャンネルではなくオープンチャンネルへ
      latest: OPEN,
    });
  });

  it("命令（1901 年秋）", () => {
    expect(nav({ kind: "orders", season: "1901f", search: "?season=1901f" })).toEqual({
      // |< は開戦前夜の外交（終わったシーズンなのでログビューアー）
      first: `/games/${G}/chat?season=ready`,
      prev: `/games/${G}/orders?season=1901s`,
      prevStep: `/games/${G}/chat?season=1901f`,
      nextStep: `/games/${G}/chat?season=1902s`,
      next: `/games/${G}/orders?season=1902s`,
      latest: OPEN,
    });
  });

  it("外交（1901 年春）：<< は |< と同じ開戦前夜でも押せる。< は開戦前夜の命令", () => {
    const n = nav({ kind: "chat", season: "1901s" });
    expect(n?.prev).toBe(`/games/${G}/chat/efg?season=ready`);
    expect(n?.first).toBe(`/games/${G}/chat/efg?season=ready`);
    expect(n?.prevStep).toBe(`/games/${G}/orders?season=ready`);
  });

  it("開戦前夜の外交：|< << < は押せない", () => {
    const n = nav({ kind: "chat", season: "ready" });
    expect([n?.first, n?.prev, n?.prevStep]).toEqual([null, null, null]);
  });

  it("開始前の卓：命令画面へのボタンは押せない", () => {
    const n = buildSeasonNav({
      gameUuid: G,
      kind: "chat",
      seasons: ["ready"],
      season: "ready",
      pathname: OPEN,
      search: "",
      ordersEnabled: false,
      latestIsOrders: false,
      latestChatPath: OPEN,
    });
    expect(n).toEqual({
      first: null,
      prev: null,
      prevStep: null,
      nextStep: null,
      next: null,
      latest: null,
    });
  });

  it("同じ画面のまま移るときはクエリを引き継ぎ、外交と命令をまたぐときは引き継がない", () => {
    const n = nav({
      kind: "chat",
      season: "1901f",
      pathname: OPEN,
      search: "?season=1901f&hide=system",
    });
    expect(n?.prev).toBe(`${OPEN}?season=1901s&hide=system`);
    expect(n?.nextStep).toBe(`/games/${G}/orders?season=1901f`);
  });

  describe("命令画面の |< は開戦前夜の外交", () => {
    it("1901 年春の命令：|< は開戦前夜の外交、<< は開戦前夜の命令（行き先が違うので押せる）", () => {
      const n = nav({ kind: "orders", season: "1901s", search: "?season=1901s" });
      expect(n?.first).toBe(`/games/${G}/chat?season=ready`);
      expect(n?.prev).toBe(`/games/${G}/orders?season=ready`);
    });

    it("開戦前夜の命令：|< は開戦前夜の外交", () => {
      const n = nav({ kind: "orders", season: "ready", search: "?season=ready" });
      expect(n?.first).toBe(`/games/${G}/chat?season=ready`);
      expect(n?.prev).toBeNull();
    });

    it("開戦前夜が最新（開始前）の命令：|< はオープンチャンネル", () => {
      const n = buildSeasonNav({
        gameUuid: G,
        kind: "orders",
        seasons: ["ready"],
        season: "ready",
        pathname: `/games/${G}/orders`,
        search: "",
        ordersEnabled: true,
        latestIsOrders: false,
        latestChatPath: OPEN,
      });
      expect(n?.first).toBe(OPEN);
    });
  });

  it("一覧にないシーズンなら undefined", () => {
    expect(nav({ kind: "chat", season: "1999s" })).toBeUndefined();
  });

  describe("撤退・調整フェイズ以外：>| と、最新のシーズンへの > >> はオープンチャンネル", () => {
    it("最新の 1 つ前の命令：> >> は >| と同じ（>> も押せる）", () => {
      const n = nav({ kind: "orders", season: "1902s" });
      expect(n?.latest).toBe(OPEN);
      expect(n?.nextStep).toBe(OPEN);
      expect(n?.next).toBe(OPEN);
    });

    it("最新の 1 つ前の外交：>> は >| と同じオープンチャンネル", () => {
      const n = nav({ kind: "chat", season: "1902s", search: "?season=1902s" });
      expect(n?.latest).toBe(OPEN);
      expect(n?.next).toBe(OPEN);
      expect(n?.nextStep).toBe(`/games/${G}/orders?season=1902s`);
    });

    it("最新の命令（タブバーから開く）：> >> >| は押せず、< はオープンチャンネル", () => {
      const n = nav({ kind: "orders", season: "1902f" });
      expect([n?.nextStep, n?.next, n?.latest]).toEqual([null, null, null]);
      expect(n?.prevStep).toBe(OPEN);
    });

    it("最新のほかのチャンネル：> >| はオープンチャンネル（命令画面へは行かない）", () => {
      const n = nav({ kind: "chat", season: "1902f" });
      expect(n?.latest).toBe(OPEN);
      expect(n?.nextStep).toBe(OPEN);
      expect(n?.next).toBeNull();
    });

    it("最新のチャンネル一覧：> >| はオープンチャンネル", () => {
      const n = nav({ kind: "chat", season: "1902f", pathname: `/games/${G}/chat` });
      expect(n?.latest).toBe(OPEN);
      expect(n?.nextStep).toBe(OPEN);
    });

    it("最新のオープンチャンネルにいれば > >> >| は押せない（フィルタ中も）", () => {
      const n = nav({ kind: "chat", season: "1902f", pathname: OPEN, search: "?hide=system" });
      expect([n?.nextStep, n?.next, n?.latest]).toEqual([null, null, null]);
    });

    it("第三者（外交の入口がログビューアー）：最新のログビューアーにいれば押せない", () => {
      const viewer = `/games/${G}/chat`;
      const n = nav({
        kind: "chat",
        season: "1902f",
        pathname: viewer,
        search: "?pov=g",
        latestChatPath: viewer,
      });
      expect([n?.nextStep, n?.next, n?.latest]).toEqual([null, null, null]);
      expect(nav({ kind: "orders", season: "1902s", latestChatPath: viewer })?.nextStep).toBe(
        viewer,
      );
    });
  });

  describe("撤退・調整フェイズ：>| と、最新のシーズンへの > >> は命令画面", () => {
    it("過去のシーズンの外交から", () => {
      const n = nav({ kind: "chat", season: "1901f", latestIsOrders: true });
      expect(n?.latest).toBe(`/games/${G}/orders`);
    });

    it("最新の 1 つ前の命令：> >> は最新の命令画面", () => {
      const n = nav({ kind: "orders", season: "1902s", latestIsOrders: true });
      expect(n?.nextStep).toBe(`/games/${G}/orders`);
      expect(n?.next).toBe(`/games/${G}/orders`);
      expect(n?.latest).toBe(`/games/${G}/orders`);
    });

    it("最新の外交（ログビューアー）：> >| は最新の命令画面", () => {
      const n = nav({
        kind: "chat",
        season: "1902f",
        pathname: `/games/${G}/chat`,
        latestIsOrders: true,
      });
      expect(n?.nextStep).toBe(`/games/${G}/orders`);
      expect(n?.latest).toBe(`/games/${G}/orders`);
    });

    it("最新の命令にいれば > >> >| は押せない", () => {
      const n = nav({ kind: "orders", season: "1902f", latestIsOrders: true });
      expect([n?.nextStep, n?.next, n?.latest]).toEqual([null, null, null]);
    });
  });

  it("カレンダーには出さない", () => {
    expect(
      buildSeasonNav({
        gameUuid: G,
        kind: "calendar",
        seasons,
        season: "1901f",
        pathname: `/games/${G}/calendar`,
        search: "?season=1901f",
        ordersEnabled: true,
        latestIsOrders: false,
        latestChatPath: OPEN,
      }),
    ).toBeUndefined();
  });
});
