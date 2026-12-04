import { useEffect, useState } from "react";
import { Link, useNavigation } from "react-router";
import type { SeasonNav } from "~/lib/season-nav";
import styles from "./GameNav.module.css";

export type { SeasonNav };

export interface GameHeaderProps {
  /** 卓番号（"#001"）。採番前は null */
  numberLabel: string | null;
  /** ページ名やシーズン（「卓情報」「1901 年春」など） */
  title: string;
  /**
   * 指定すると、タイトルの左右にシーズンを切り替えるボタンを出す（チャット・命令）。
   * prevStep / nextStep があれば、外交と命令を交互にたどる < > も出す
   */
  seasonNav?: SeasonNav;
  /** タイトルに添えるフェイズ名（「撤退フェイズ」など。現在のシーズンを見ているときだけ） */
  phase?: string | null;
}

/** サイトヘッダの下に出す卓ヘッダ（「#001： 卓情報」） */
export const GameHeader = ({
  numberLabel,
  title,
  seasonNav,
  phase,
}: GameHeaderProps) => {
  // 狭い画面ではフェイズ名ごと 2 行目に回す（途中で折り返さない）
  const heading = (
    <h2>
      <span className={styles.nowrap}>
        {numberLabel ? `${numberLabel}： ${title}` : title}
      </span>
      {phase && (
        <>
          {" "}
          <span className={styles.nowrap}>{phase}</span>
        </>
      )}
    </h2>
  );
  if (!seasonNav) return <div className={styles.header}>{heading}</div>;
  return (
    <div className={`${styles.header} ${styles.withSeasonNav}`}>
      <nav className={styles.seasonNav} aria-label="前へ">
        <NavButton to={seasonNav.first} label="開戦前夜へ" icon="first" />
        <NavButton to={seasonNav.prev} label="前のシーズンへ" icon="double" />
        {seasonNav.prevStep !== undefined && (
          <NavButton
            to={seasonNav.prevStep}
            label={stepLabel(seasonNav.prevStep)}
            icon="single"
          />
        )}
      </nav>
      {heading}
      <nav className={styles.seasonNav} aria-label="後へ">
        {seasonNav.nextStep !== undefined && (
          <NavButton
            to={seasonNav.nextStep}
            label={stepLabel(seasonNav.nextStep)}
            icon="single"
            right
          />
        )}
        <NavButton
          to={seasonNav.next}
          label="次のシーズンへ"
          icon="double"
          right
        />
        <NavButton
          to={seasonNav.latest}
          label="最新のシーズンへ"
          icon="first"
          right
        />
      </nav>
    </div>
  );
};

/** < > の読み上げ（行き先が外交か命令か） */
const stepLabel = (to: string | null) =>
  to == null
    ? "外交・命令の切り替え"
    : new URL(to, "http://x").pathname.endsWith("/orders")
      ? "命令画面へ"
      : "外交画面へ";

/** |<（端）、<<（1 シーズン）、<（外交・命令の切り替え）。右向きは左向きを反転する */
type Icon = "first" | "double" | "single";

const ICON_PATHS: Record<Icon, string> = {
  first: "M11 3 6 8l5 5M3.5 3v10",
  double: "M8.5 3 3.5 8l5 5M13.5 3l-5 5 5 5",
  single: "M10 3 5 8l5 5",
};

const NavIcon = ({ icon, right }: { icon: Icon; right: boolean }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    {/* 反転は svg の style でなく中で行う（押したときに svg を縮める transform とぶつけない） */}
    <path
      d={ICON_PATHS[icon]}
      transform={right ? "matrix(-1 0 0 1 16 0)" : undefined}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const NavButton = ({
  to,
  label,
  icon,
  right = false,
}: {
  to: string | null;
  label: string;
  icon: Icon;
  /** 右向き（後へ） */
  right?: boolean;
}) => {
  const navigation = useNavigation();
  // 押したボタンだけを覚えておく（>> と >| のように行き先が同じボタンが、両方青くならないように）
  const [clicked, setClicked] = useState(false);
  useEffect(() => {
    if (navigation.state === "idle") setClicked(false);
  }, [navigation.state]);
  // 移り先のデータを待っている間は青くする（押せたことがすぐ分かるように）。
  // NavLink の isPending はクエリ（?season=）を見ないので、行き先をパスとクエリで比べる
  const pending =
    clicked &&
    to != null &&
    navigation.location != null &&
    `${navigation.location.pathname}${navigation.location.search}` === to;
  return to == null ? (
    <span
      className={styles.seasonNavButton}
      aria-disabled="true"
      aria-label={label}
      role="link"
    >
      <NavIcon icon={icon} right={right} />
    </span>
  ) : (
    <Link
      to={to}
      className={
        pending
          ? `${styles.seasonNavButton} ${styles.pending}`
          : styles.seasonNavButton
      }
      aria-label={label}
      preventScrollReset
      onClick={() => setClicked(true)}
    >
      <NavIcon icon={icon} right={right} />
    </Link>
  );
};
