import {
  type TransitionEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { SeasonResultMap } from "~/components/board/SeasonResultMap";
import type { BoardSnapshot } from "~/lib/board";
import type { SeasonResult } from "~/lib/orders";
import styles from "./Chat.module.css";

interface PanelData {
  board: BoardSnapshot;
  result: SeasonResult | null;
}

/**
 * 読んだ地図のデータ（卓 × シーズン）。終わったシーズンの結果は変わらないので、
 * 新しい発言で画面を読み直しても、同じものを取りに行かない
 */
const cache = new Map<string, Promise<PanelData | null>>();

const load = (gameUuid: string, season: string, cacheable: boolean) => {
  const key = `${gameUuid}:${season}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const promise = fetch(
    `/api/games/${encodeURIComponent(gameUuid)}/board-panel?${new URLSearchParams({ season })}`,
  )
    .then((res) => (res.ok ? (res.json() as Promise<PanelData | null>) : null))
    .catch(() => null);
  // 今のシーズン（開戦前夜の盤面の編集など、まだ変わりうる）は覚えない
  if (cacheable) {
    cache.set(key, promise);
    // 読めなかったら、次に開いたときにまた読む
    void promise.then((d) => {
      if (d == null) cache.delete(key);
    });
  }
  return promise;
};

export interface ChatBoardPanelProps {
  gameUuid: string;
  /** 地図に出すシーズン（見ているシーズンの直前。開戦前夜と 1901 年春は開戦前夜） */
  season: string;
  /** 地図の上に出す見出し（「1901 年秋の結果」「初期配置」） */
  label: string;
  /** 結果がもう変わらないシーズンか（覚えておいて読み直さない） */
  cacheable: boolean;
  /** 出しているか（出していないときも、すぐ出せるように先に読んでおく） */
  open: boolean;
  /**
   * 開け閉めを動かして見せるか（ボタンで切り替えたときだけ。
   * 画面を開いたときに、覚えていた状態に戻すところは動かさない）
   */
  animated: boolean;
  /** 地図の下のつまみ（ベロ）を押したとき */
  onClose: () => void;
}

/**
 * チャット画面の見出しのバーの下に出す地図（直前のシーズンの行軍結果と命令の矢印）。
 * 開け閉めはロールカーテンのように上下に動かし、地図の下端の中央に、上に巻き上げるつまみ（ベロ）を付ける
 */
export const ChatBoardPanel = ({
  gameUuid,
  season,
  label,
  cacheable,
  open,
  animated,
  onClose,
}: ChatBoardPanelProps) => {
  const [data, setData] = useState<{
    season: string;
    value: PanelData | null;
  } | null>(null);
  useEffect(() => {
    let active = true;
    void load(gameUuid, season, cacheable).then((value) => {
      if (active) setData({ season, value });
    });
    return () => {
      active = false;
    };
  }, [gameUuid, season, cacheable]);

  // 閉じる動きのあいだも中身を残す（巻き上げ終わってから外す）
  const [mounted, setMounted] = useState(open);
  // 開き終わったか。動いているあいだは中身を枠で切り、開き終わったら地域の情報カードを地図の下にはみ出させる
  const [settled, setSettled] = useState(open);
  const bodyRef = useRef<HTMLDivElement>(null);

  const finish = (nowOpen: boolean) => {
    const el = bodyRef.current;
    if (nowOpen) {
      // 開き終わったら高さを中身に任せる（地図を読み込み終えて高さが変わっても追従する）
      if (el) el.style.height = "";
      setSettled(true);
    } else {
      setMounted(false);
    }
  };

  // 高さを今の高さから、開くなら中身の高さへ、閉じるなら 0 へ動かす
  // （grid の 0fr ⇔ 1fr で動かすと、途中で入れ物と中身の高さがずれて、つまみが地図の下端から離れるため）
  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    if (open) setMounted(true);
    else setSettled(false);
    if (!animated) {
      el.style.height = open ? "" : "0px";
      if (open) setSettled(true);
      else setMounted(false);
      return;
    }
    const from = el.getBoundingClientRect().height;
    const to = open ? el.scrollHeight : 0;
    if (from === to) {
      finish(open);
      return;
    }
    el.style.height = `${from}px`;
    // 始まりの高さを確定させてから、終わりの高さを入れる
    void el.offsetHeight;
    el.style.height = `${to}px`;
  }, [open, animated]);

  const handleTransitionEnd = (e: TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.propertyName !== "height") return;
    finish(open);
  };

  const shown = open || mounted;
  const value = data?.season === season ? data.value : undefined;
  return (
    <div
      className={`${styles.boardPanel} ${animated ? styles.boardPanelAnimated : ""}`}
    >
      <div
        ref={bodyRef}
        className={`${styles.boardPanelBody} ${settled ? styles.boardPanelSettled : ""}`}
        onTransitionEnd={handleTransitionEnd}
      >
        {shown && (
          <div className={styles.boardPanelInner}>
            <p className={styles.boardPanelLabel}>{label}</p>
            {value === undefined ? (
              <p className={styles.boardPanelMessage}>
                地図を読み込んでいます…
              </p>
            ) : value === null ? (
              <p className={styles.boardPanelMessage}>
                地図を読み込めませんでした
              </p>
            ) : (
              <SeasonResultMap
                units={value.board.units}
                territories={value.board.territories}
                result={value.result}
              />
            )}
          </div>
        )}
      </div>
      {/* 地図の下端と一緒に上がっていくよう、閉じる動きのあいだも出しておく */}
      {shown && (
        <button
          type="button"
          className={styles.boardPanelPull}
          aria-label="地図を閉じる"
          title="地図を閉じる"
          // 閉じる動きのあいだにもう一度押されても、開き直さない
          disabled={!open}
          onClick={onClose}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path
              d="M3.5 10 8 5.5l4.5 4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
    </div>
  );
};

const STORAGE_KEY = "moe3:chat-board-panel";

/**
 * 地図を出しているか（ブラウザに覚え、チャンネルや卓を移っても同じ状態にする。最初は出さない）。
 * チャンネル画面とログビューアーで同じ状態を使う
 */
export const useBoardPanelOpen = () => {
  const [open, setOpen] = useState(false);
  // ボタンで切り替えたか（覚えていた状態に戻すときは、開け閉めを動かさない）
  const [animated, setAnimated] = useState(false);
  useEffect(() => {
    try {
      setOpen(window.localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // 読めない環境では出さない状態から
    }
  }, []);
  const toggle = () => {
    setAnimated(true);
    setOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // 覚えられなくても切り替えはできる
      }
      return next;
    });
  };
  return [open, toggle, animated] as const;
};

/** 見出しのバーの右端に置く、地図の表示・非表示を切り替えるボタン */
export const BoardPanelButton = ({
  open,
  onClick,
}: {
  open: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    className={`${styles.boardPanelButton} ${open ? styles.boardPanelButtonActive : ""}`}
    aria-label="地図"
    title={open ? "地図を閉じる" : "地図を出す"}
    aria-pressed={open}
    onClick={onClick}
  >
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    >
      <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" />
      <path d="M9 4v13.5M15 6.5V20" />
    </svg>
  </button>
);
