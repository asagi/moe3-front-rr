import { describe, expect, it } from "vitest";
import {
  type ChatMessage,
  boardPanelOf,
  defeatedPersonalIds,
  filterCategoriesFor,
  filterLog,
  parsePowerFilter,
  powerFilterParams,
  firstUnreadOf,
} from "~/lib/chat";

const msg = (id: string, o: Partial<ChatMessage> = {}): ChatMessage => ({
  message_uuid: id,
  sender: "f",
  sender_kind: "power",
  sender_user: null,
  turn: "1901s",
  context: "…",
  kind: "public",
  recipients: null,
  created_at: "2026-12-02 09:00",
  ...o,
});

describe("firstUnreadOf", () => {
  const self = { power: "g" as const, username: "asagi" };

  it("そのチャンネルの、既読の位置より新しい最初の発言", () => {
    const messages = [msg("01"), msg("02"), msg("03")];
    expect(firstUnreadOf(messages, self, "open", "01")).toBe("02");
    expect(firstUnreadOf(messages, self, "open", "03")).toBeNull();
  });

  it("システムメッセージと自分の発言は未読にしない", () => {
    const messages = [
      msg("02", { sender_kind: "system", kind: "system", sender: null }),
      msg("03", { sender: "g" }),
      msg("04"),
    ];
    expect(firstUnreadOf(messages, self, "open", "01")).toBe("04");
  });

  it("管理人の視点でオープンチャンネルに混ぜて見える密談・独り言は使わない", () => {
    const admin = { power: null, username: "admin" };
    const messages = [
      msg("01"),
      msg("02", { kind: "confidential", sender: "e", recipients: ["f"] }),
      msg("03", { kind: "personal", sender: "f" }),
    ];
    // 既読の位置（オープンチャンネルの発言）は 01 まで。02・03 は別のチャンネルなので未読にしない
    expect(firstUnreadOf(messages, admin, "open", "01")).toBeNull();
    expect(firstUnreadOf([...messages, msg("04")], admin, "open", "01")).toBe(
      "04",
    );
  });
});

describe("boardPanelOf", () => {
  const seasons = ["ready", "1901s", "1901f", "1902s"];

  it("今のメインフェイズを見ているときだけ、今の盤面も使う（覚えておかない）", () => {
    expect(boardPanelOf(seasons, "1902s", "main")).toEqual({
      season: "1901f",
      label: "1901 年秋の結果",
      current: "1902s",
      cacheable: false,
    });
  });

  it("撤退・調整フェイズや過去のシーズンでは、直前のシーズンの盤面だけ", () => {
    expect(boardPanelOf(seasons, "1902s", "retreat")).toMatchObject({
      current: null,
      cacheable: true,
    });
    expect(boardPanelOf(seasons, "1901f", "main")).toMatchObject({
      season: "1901s",
      current: null,
      cacheable: true,
    });
  });

  it("1901 年春のメインフェイズは、初期配置に今の盤面を重ねる", () => {
    expect(boardPanelOf(["ready", "1901s"], "1901s", "main")).toEqual({
      season: "ready",
      label: "初期配置",
      current: "1901s",
      cacheable: false,
    });
  });
});

describe("filterLog（他国間の密談）", () => {
  const messages = [
    msg("01"),
    msg("02", { kind: "confidential", sender: "g", recipients: ["f"] }),
    msg("03", { kind: "confidential", sender: "e", recipients: ["g", "f"] }),
    msg("04", { kind: "masked", sender: "a", recipients: ["r"] }),
    // 終わったシーズンは他国間の密談も本文つきで届く
    msg("05", { kind: "confidential", sender: "e", recipients: ["f"] }),
  ];
  const ids = (list: ChatMessage[]) => list.map((m) => m.message_uuid);

  it("自国が関わらない密談だけを隠す", () => {
    expect(
      ids(
        filterLog(messages, {
          pov: null,
          self: "g",
          hidden: new Set(["othersPrivate"]),
        }),
      ),
    ).toEqual(["01", "02", "03"]);
  });

  it("自国の密談だけを隠す", () => {
    expect(
      ids(
        filterLog(messages, {
          pov: null,
          self: "g",
          hidden: new Set(["private"]),
        }),
      ),
    ).toEqual(["01", "04", "05"]);
  });

  it("自国がなければ他国間の密談で分けない", () => {
    expect(
      ids(
        filterLog(messages, {
          pov: null,
          self: null,
          hidden: new Set(["othersPrivate"]),
        }),
      ),
    ).toEqual(["01", "02", "03", "04", "05"]);
  });

  it("視点の国が関わらない密談は本文を伏せ、他国の独り言は隠す", () => {
    const list = filterLog(
      [
        ...messages,
        msg("06", { kind: "personal", sender: "g" }),
        msg("07", { kind: "personal", sender: "e" }),
      ],
      { pov: "g", self: "g", hidden: new Set() },
    );
    expect(ids(list)).toEqual(["01", "02", "03", "04", "05", "06"]);
    expect(list.map((m) => m.kind)).toEqual([
      "public",
      "confidential",
      "confidential",
      "masked",
      "masked",
      "personal",
    ]);
    expect(list[4]).toMatchObject({ context: null, recipients: ["f"] });
  });
});

describe("filterLog（国の絞り込み）", () => {
  const messages = [
    msg("01", { kind: "system", sender: null, sender_kind: "system" }),
    msg("02", { sender: "g" }),
    msg("03", { kind: "confidential", sender: "g", recipients: ["f"] }),
    msg("04", { kind: "confidential", sender: "e", recipients: ["g", "f"] }),
    msg("05", { kind: "masked", sender: "e", recipients: ["g"] }),
    msg("06", { sender: null, sender_kind: "admin" }),
    msg("07", { kind: "personal", sender: "g" }),
  ];
  const ids = (list: ChatMessage[]) => list.map((m) => m.message_uuid);
  const run = (powerFilter: Parameters<typeof filterLog>[1]["powerFilter"]) =>
    ids(filterLog(messages, { pov: null, hidden: new Set(), powerFilter }));

  it("OR は外した国が発言者の発言を隠す（システムメッセージは常に出す）", () => {
    expect(
      run({ mode: "or", hidden: new Set(["g", "admin"]), included: new Set() }),
    ).toEqual(["01", "04", "05"]);
  });

  it("AND は選んだ国が全員関わる（発言者か宛先の）発言だけを出す", () => {
    expect(
      run({ mode: "and", hidden: new Set(), included: new Set(["g", "f"]) }),
    ).toEqual(["01", "03", "04"]);
    // 1 か国なら、その国の公開発言・独り言と、その国が宛先の密談も出る（管理人発言は出ない）
    expect(
      run({ mode: "and", hidden: new Set(), included: new Set(["g"]) }),
    ).toEqual(["01", "02", "03", "04", "05", "07"]);
  });

  it("AND で国を選んでいなければ絞らない", () => {
    expect(
      run({ mode: "and", hidden: new Set(), included: new Set() }),
    ).toEqual(["01", "02", "03", "04", "05", "06", "07"]);
  });
});

describe("parsePowerFilter / powerFilterParams", () => {
  it("OR は ?hidePowers=、AND は ?powerMode=and&powers= で持つ", () => {
    const or = parsePowerFilter(new URLSearchParams("hidePowers=gx"));
    expect(or).toEqual({
      mode: "or",
      hidden: new Set(["g", "admin"]),
      included: new Set(),
    });
    expect(powerFilterParams(or)).toEqual({
      powerMode: null,
      powers: null,
      hidePowers: "gx",
    });
    const and = parsePowerFilter(
      new URLSearchParams("powerMode=and&powers=gfz&hidePowers=e"),
    );
    expect(and).toEqual({
      mode: "and",
      hidden: new Set(),
      included: new Set(["f", "g"]),
    });
    expect(powerFilterParams(and)).toEqual({
      powerMode: "and",
      powers: "fg",
      hidePowers: null,
    });
  });
});

describe("filterCategoriesFor", () => {
  it("自国があれば密談の次に他国間の密談を足す", () => {
    expect(filterCategoriesFor(["system", "open", "private"], "g")).toEqual([
      "system",
      "open",
      "private",
      "othersPrivate",
    ]);
  });

  it("自国がないか密談がなければそのまま", () => {
    expect(filterCategoriesFor(["system", "open", "private"], null)).toEqual([
      "system",
      "open",
      "private",
    ]);
    expect(filterCategoriesFor(["system", "open"], "g")).toEqual([
      "system",
      "open",
    ]);
  });
});

describe("defeatedPersonalIds", () => {
  const personal = (id: string, sender: "f" | "g") =>
    msg(id, { kind: "personal", sender });

  it("フェイズの始めから滅亡している国の独り言はすべて", () => {
    const messages = [personal("01", "f"), personal("02", "g"), msg("03")];
    expect([...defeatedPersonalIds(messages, ["f"])]).toEqual(["01"]);
  });

  it("途中の盤面編集で滅亡したら、最後にユニットか領土が減った通知より後だけ", () => {
    const removed = msg("02", {
      sender: null,
      sender_kind: "system",
      kind: "system",
      notice: {
        type: "unit_removed",
        params: { unit: { power: "f", kind: "a", location: "par" } },
      },
    });
    const released = msg("04", {
      sender: null,
      sender_kind: "system",
      kind: "system",
      notice: {
        type: "territory_released",
        params: { province: "bre", old_power: "f" },
      },
    });
    const messages = [
      personal("01", "f"),
      removed,
      personal("03", "f"),
      released,
      personal("05", "f"),
    ];
    expect([...defeatedPersonalIds(messages, ["f"])]).toEqual(["05"]);
  });
});
