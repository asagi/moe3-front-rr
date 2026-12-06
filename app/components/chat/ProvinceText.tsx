import { findProvince, provinceNames } from "~/lib/board";
import { splitProvinceCodes } from "~/lib/province-text";
import styles from "./Chat.module.css";

/**
 * 発言の本文。地名略号（Bur、StP/sc など）を目立たせ、地名を title に出す。
 * 前後の空白・改行は落とす（trim 前に保存された発言で、吹き出しの下に空行が出ないように）
 */
export const ProvinceText = ({ text }: { text: string }) => (
  <>
    {splitProvinceCodes(text.trim()).map((part, i) => {
      const province = part.code ? findProvince(part.code) : null;
      return province ? (
        <span key={i} className={styles.provinceCode} title={provinceNames(province)}>
          {part.text}
        </span>
      ) : (
        part.text
      );
    })}
  </>
);
