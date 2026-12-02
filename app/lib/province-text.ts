import boardDefaults from "~/components/board/boardDefaults.json";
import type { Province } from "~/components/board/types";

// 発言の本文の中の地名略号（Bur、Mun、StP/sc など）を見つける。チャットでハイライトするのに使う

/** 本文の切れ端。地名略号なら code に地域のコード（ベースのコード。"stp" など）を入れる */
export type ProvinceTextPart = { text: string; code?: string };

const BASE_CODES = (boardDefaults.provinces as Province[])
  .map((p) => p.code)
  .filter((code) => !code.includes("_"));

// 略号（大文字・小文字は区別しない）。海岸の区分（Spa/nc、StP(SC)、Bul_ec）はまとめて 1 つにする。
// 前後が英数字なら一致させない（Paris の Par、warm の war は対象外）。日本語に挟まれていれば一致する
const CODE_PATTERN = new RegExp(
  `(?<![A-Za-z0-9])(${BASE_CODES.join("|")})(?:[/_](?:nc|sc|ec)|\\((?:nc|sc|ec)\\))?(?![A-Za-z0-9])`,
  "gi",
);

// URL の中は対象外にする
const URL_PATTERN = /https?:\/\/\S+/g;

const splitCodes = (text: string): ProvinceTextPart[] => {
  const parts: ProvinceTextPart[] = [];
  let last = 0;
  for (const m of text.matchAll(CODE_PATTERN)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index) });
    parts.push({ text: m[0], code: m[1].toLowerCase() });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
};

/** 本文を、ふつうの文字列と地名略号に分ける（つなげると元の本文に戻る） */
export const splitProvinceCodes = (text: string): ProvinceTextPart[] => {
  const parts: ProvinceTextPart[] = [];
  let last = 0;
  for (const m of text.matchAll(URL_PATTERN)) {
    parts.push(...splitCodes(text.slice(last, m.index)));
    parts.push({ text: m[0] });
    last = m.index + m[0].length;
  }
  parts.push(...splitCodes(text.slice(last)));
  return parts.filter((p) => p.text !== "");
};
