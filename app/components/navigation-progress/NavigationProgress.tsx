import { useEffect, useState } from "react";
import { useNavigation } from "react-router";
import styles from "./NavigationProgress.module.css";

/** 遷移がこれより早く終わるときは、バーを出さない（一瞬だけ光るのを防ぐ） */
const SHOW_DELAY_MS = 150;
/** 読み込みが終わってから、伸び切ったバーを消すまで */
const HIDE_DELAY_MS = 400;

export type NavigationProgressPhase = "hidden" | "loading" | "done";

/**
 * ページの移動中に、サイトヘッダのすぐ下に出す細いバー。
 * 親（ヘッダの入れ物）は position: sticky などで位置の基準になっていること。
 * どこまで読めたかは分からないので、少しずつ伸ばしていき、終わったら端まで伸ばして消す
 */
export function NavigationProgress() {
  const navigation = useNavigation();
  const busy = navigation.state !== "idle";
  const [phase, setPhase] = useState<NavigationProgressPhase>("hidden");

  useEffect(() => {
    if (busy) {
      const timer = setTimeout(() => setPhase("loading"), SHOW_DELAY_MS);
      return () => clearTimeout(timer);
    }
    setPhase((current) => (current === "loading" ? "done" : current));
  }, [busy]);

  useEffect(() => {
    if (phase !== "done") return;
    const timer = setTimeout(() => setPhase("hidden"), HIDE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  return <NavigationProgressBar phase={phase} />;
}

/** バーの見た目だけ（Storybook で各状態を見るため分けている） */
export function NavigationProgressBar({ phase }: { phase: NavigationProgressPhase }) {
  if (phase === "hidden") return null;
  return (
    <div
      className={styles.bar}
      data-phase={phase}
      role="progressbar"
      aria-label="読み込み中"
      aria-busy={phase === "loading"}
    />
  );
}
