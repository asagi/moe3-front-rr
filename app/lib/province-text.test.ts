import { describe, expect, it } from "vitest";
import { splitProvinceCodes } from "~/lib/province-text";

const codes = (text: string) =>
  splitProvinceCodes(text)
    .filter((p) => p.code)
    .map((p) => [p.text, p.code]);

describe("splitProvinceCodes", () => {
  it("命令の表記の略号を見つける", () => {
    expect(codes("A Bur - Mun")).toEqual([
      ["Bur", "bur"],
      ["Mun", "mun"],
    ]);
  });

  it("大文字・小文字は区別しない", () => {
    expect(codes("bur BUR Bur")).toHaveLength(3);
  });

  it("英単語の一部は対象外", () => {
    expect(codes("Paris is warm")).toEqual([]);
  });

  it("日本語に挟まれた略号は対象", () => {
    expect(codes("Burへ行く")).toEqual([["Bur", "bur"]]);
  });

  it("海岸の区分はまとめて 1 つにする", () => {
    expect(codes("F StP/sc - Bot、F spa/nc")).toEqual([
      ["StP/sc", "stp"],
      ["Bot", "bot"],
      ["spa/nc", "spa"],
    ]);
  });

  it("海岸の区分の括弧の形（サイトの表記）もまとめて 1 つにする", () => {
    expect(codes("F StP(SC) - Bot")).toEqual([
      ["StP(SC)", "stp"],
      ["Bot", "bot"],
    ]);
  });

  it("URL の中は対象外", () => {
    expect(codes("https://example.com/par/bur を見て Bur")).toEqual([["Bur", "bur"]]);
  });

  it("つなげると元の本文に戻る", () => {
    const text = "春は Mun → Bur、https://x.test/mun も見て。\nTyr は空ける";
    expect(
      splitProvinceCodes(text)
        .map((p) => p.text)
        .join(""),
    ).toBe(text);
  });
});
