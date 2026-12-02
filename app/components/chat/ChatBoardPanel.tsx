import { useEffect, useState } from "react";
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
}

/** チャット画面の見出しのバーの下に出す地図（直前のシーズンの行軍結果と命令の矢印） */
export const ChatBoardPanel = ({ gameUuid, season, label, cacheable, open }: ChatBoardPanelProps) => {
  const [data, setData] = useState<{ season: string; value: PanelData | null } | null>(null);
  useEffect(() => {
    let active = true;
    void load(gameUuid, season, cacheable).then((value) => {
      if (active) setData({ season, value });
    });
    return () => {
      active = false;
    };
  }, [gameUuid, season, cacheable]);

  if (!open) return null;
  const value = data?.season === season ? data.value : undefined;
  return (
    <div className={styles.boardPanel}>
      <p className={styles.boardPanelLabel}>{label}</p>
      {value === undefined ? (
        <p className={styles.boardPanelMessage}>地図を読み込んでいます…</p>
      ) : value === null ? (
        <p className={styles.boardPanelMessage}>地図を読み込めませんでした</p>
      ) : (
        <SeasonResultMap
          units={value.board.units}
          territories={value.board.territories}
          result={value.result}
        />
      )}
    </div>
  );
};

const STORAGE_KEY = "moe3:chat-board-panel";

/** 地図を出しているか（ブラウザに覚え、チャンネルや卓を移っても同じ状態にする。最初は出さない） */
export const useBoardPanelOpen = () => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      setOpen(window.localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // 読めない環境では出さない状態から
    }
  }, []);
  const toggle = () =>
    setOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // 覚えられなくても切り替えはできる
      }
      return next;
    });
  return [open, toggle] as const;
};

/** 見出しのバーの右端に置く、地図の表示・非表示を切り替えるボタン */
export const BoardPanelButton = ({ open, onClick }: { open: boolean; onClick: () => void }) => (
  <button
    type="button"
    className={`${styles.boardPanelButton} ${open ? styles.boardPanelButtonActive : ""}`}
    aria-label="地図"
    title={open ? "地図を閉じる" : "地図を出す"}
    aria-pressed={open}
    onClick={onClick}
  >
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" />
      <path d="M9 4v13.5M15 6.5V20" />
    </svg>
  </button>
);
