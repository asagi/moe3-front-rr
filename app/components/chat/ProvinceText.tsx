import { findProvince, provinceNames } from "~/lib/board";
import { splitProvinceCodes } from "~/lib/province-text";
import styles from "./Chat.module.css";

/** 発言の本文。地名略号（Bur、StP/sc など）を目立たせ、地名を title に出す */
export const ProvinceText = ({ text }: { text: string }) => (
  <>
    {splitProvinceCodes(text).map((part, i) => {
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
