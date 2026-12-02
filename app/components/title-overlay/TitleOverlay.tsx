import styles from "./TitleOverlay.module.css";

type QuoteLine = {
  /** 原文（英語）。出典の記録として保持し、表示はしない */
  en: string;
  /** 和訳 */
  ja: string;
  /** 締めの一文として強調する */
  emphasis?: boolean;
};

const QUOTE_LINES: QuoteLine[] = [
  {
    en: "Luck plays no part in Diplomacy. Cunning and cleverness, honesty and perfectly-timed betrayal are the tools needed to outwit your fellow players. The most skillful negotiator will climb to victory over the backs of both enemies and friends.",
    ja: "ディプロマシーに運の要素はない。狡猾さと知恵、誠実さ、そして絶妙なタイミングの裏切り——それこそが、ほかのプレイヤーを出し抜くための武器だ。最も巧みな交渉人が、敵も味方も踏み台にして勝利へと登りつめる。",
  },
  {
    en: "Who do you trust?",
    ja: "あなたは、誰を信じる？",
    emphasis: true,
  },
];

const QUOTE_SOURCE = {
  name: "Avalon Hill",
  url: "https://www.avalonhill.com/",
};

export interface TitleOverlayProps {
  /** 閉じたとき（✕ でも、膜のどこを押しても閉じる） */
  onClose: () => void;
}

/**
 * トップページの地図に重ねるタイトル（と、ディプロマシーを紹介する引用文）。
 * 地図全体を半透明の白い膜で覆い、そのあいだは地図の地域を押せない。
 * 親（position: relative）いっぱいに広がる
 */
export const TitleOverlay = ({ onClose }: TitleOverlayProps) => (
  // 膜のどこを押しても閉じる（キーボードでは ✕ ボタンで閉じる）
  <div className={styles.veil} onClick={onClose}>
    <div className={styles.card}>
      <button
        type="button"
        className={styles.close}
        aria-label="タイトルを閉じる"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path
            d="M4 4l8 8M12 4l-8 8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <h2 className={styles.title}>Diplomacy MOE</h2>
      {/* タイトルの下の飾り線（細い線の中央に小さな菱形） */}
      <div className={styles.ornament} aria-hidden="true">
        <span className={styles.ornamentMark}>◆</span>
      </div>
      <figure className={styles.quote}>
        <blockquote>
          {QUOTE_LINES.map((line) => (
            <p key={line.ja} className={line.emphasis ? styles.emphasis : undefined}>
              {line.ja}
            </p>
          ))}
        </blockquote>
        <figcaption className={styles.source}>
          —{" "}
          <cite>
            <a
              href={QUOTE_SOURCE.url}
              target="_blank"
              rel="noopener noreferrer"
              // 膜を押すとタイトルが閉じるので、出典のリンクでは閉じない
              onClick={(e) => e.stopPropagation()}
            >
              {QUOTE_SOURCE.name}
            </a>
          </cite>
        </figcaption>
      </figure>
    </div>
  </div>
);
