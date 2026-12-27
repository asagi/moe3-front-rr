import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import {
  type LogCategory,
  LOG_CATEGORIES,
  NO_POWER_FILTER,
  type PowerFilter,
  type PowerFilterMode,
  SENDER_FILTER_KEYS,
  isPowerFiltering,
  logCategoryLabel,
} from "~/lib/chat";
import { PowerImage } from "~/components/power-image/PowerImage";
import {
  type GameRegulation,
  POWERS,
  POWER_LABELS,
  type PowerCode,
} from "~/lib/game";
import styles from "./ChatLog.module.css";

export interface ChatLogToolbarProps {
  /** 視点のメニューとボタンに出す国の画像の種類（視点変更を使うときだけ要る） */
  faceType?: GameRegulation["face_type"];
  /** 視点にしている国（null なら指定なし） */
  pov?: PowerCode | null;
  /** 視点変更を使えるか（開戦前夜・感想戦は国ごとの密談がないので使えない） */
  povEnabled?: boolean;
  /** 出さない種類 */
  hidden: ReadonlySet<LogCategory>;
  /** フィルタに出す種類（進行中の卓は独り言が見えないので出さない） */
  categories: LogCategory[];
  /** 視点を変えたとき。指定しなければ視点変更のボタンを出さない（オープンチャンネル） */
  onPovChange?: (pov: PowerCode | null) => void;
  onHiddenChange: (hidden: Set<LogCategory>) => void;
  /** 国での絞り込み（OR: 外した国が発言者の発言を隠す / AND: 選んだ国が全員関わる発言だけを出す） */
  powerFilter?: PowerFilter;
  /** 国での絞り込みを変えたとき。指定しなければフィルタに国の項目を出さない（開戦前夜・感想戦） */
  onPowerFilterChange?: (filter: PowerFilter) => void;
  /**
   * bar: 卓ヘッダの下に固定するバーとして出す（ログビューアー）。
   * inline: ボタンだけを出す（チャンネル画面の見出しのバーの右端に置く）
   */
  variant?: "bar" | "inline";
  /** ツールバーの右端に足すボタン（地図のボタン） */
  actions?: ReactNode;
  /** バーの下に、バーと一緒に固定して出すもの（地図。bar のときだけ） */
  children?: ReactNode;
}

/** ログビューアーの上のツールバー（視点変更とフィルタ）。オープンチャンネルではフィルタだけを使う */
export const ChatLogToolbar = ({
  faceType = "girls",
  pov = null,
  povEnabled = false,
  hidden,
  categories,
  onPovChange,
  onHiddenChange,
  powerFilter = NO_POWER_FILTER,
  onPowerFilterChange,
  variant = "bar",
  actions,
  children,
}: ChatLogToolbarProps) => {
  const [open, setOpen] = useState<"pov" | "filter" | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  // メニューの外側クリック・Escape で閉じる
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const activePov = povEnabled ? pov : null;
  const filtering =
    categories.some((c) => hidden.has(c)) ||
    (onPowerFilterChange != null && isPowerFiltering(powerFilter));
  const toggle = (menu: "pov" | "filter") =>
    setOpen((v) => (v === menu ? null : menu));

  const toolbar = (
    <div
      ref={rootRef}
      className={variant === "inline" ? styles.toolbarInline : styles.toolbar}
    >
      {activePov && (
        <span className={styles.toolbarStatus}>
          {POWER_LABELS[activePov]}の視点
        </span>
      )}
      {onPovChange && (
        <ToolButton
          label="視点変更"
          title={
            povEnabled ? "視点変更" : "開戦前夜と感想戦では視点変更できません"
          }
          active={activePov != null}
          disabled={!povEnabled}
          expanded={open === "pov"}
          controls={open === "pov" ? panelId : undefined}
          onClick={() => toggle("pov")}
        >
          {/* 視点を選んでいるあいだは、目のアイコンの代わりにその国の画像を出す */}
          {activePov ? (
            <PowerImage faceType={faceType} code={activePov} size={28} />
          ) : (
            <EyeIcon />
          )}
        </ToolButton>
      )}
      <ToolButton
        label="フィルタ"
        title="フィルタ"
        active={filtering}
        expanded={open === "filter"}
        controls={open === "filter" ? panelId : undefined}
        onClick={() => toggle("filter")}
      >
        <FilterIcon />
      </ToolButton>
      {actions}

      {open === "pov" && onPovChange && (
        // iOS の Safari では fieldset の legend が枠の外にずれて描かれるので、div と見出しで組む
        <div
          id={panelId}
          className={styles.menu}
          role="group"
          aria-labelledby={`${panelId}-title`}
        >
          <p id={`${panelId}-title`} className={styles.menuTitle}>
            視点
          </p>
          <p className={styles.menuNote}>
            選んだ国が進行中に見ていたとおりに表示します
          </p>
          {/* 国の画像のタイルで選ぶ（先頭は「指定なし」） */}
          <div className={styles.povChoices}>
            {[{ code: null, label: "指定なし" }, ...POWERS].map((p) => (
              <label
                key={p.code ?? "none"}
                className={styles.povChoice}
                data-checked={activePov === p.code}
              >
                <input
                  type="radio"
                  className="sr-only"
                  name={`${panelId}-pov`}
                  checked={activePov === p.code}
                  onChange={() => {
                    onPovChange(p.code);
                    setOpen(null);
                  }}
                />
                {p.code ? (
                  <PowerImage faceType={faceType} code={p.code} size={40} />
                ) : (
                  <span className={styles.povNone} aria-hidden="true">
                    <EyeIcon />
                  </span>
                )}
                <span>{p.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}
      {open === "filter" && (
        <div
          id={panelId}
          className={styles.menu}
          role="group"
          aria-labelledby={`${panelId}-title`}
        >
          <p id={`${panelId}-title`} className={styles.menuTitle}>
            表示する発言
          </p>
          {LOG_CATEGORIES.filter((c) => categories.includes(c.value)).map(
            (c) => (
              <label key={c.value} className={styles.menuItem}>
                <input
                  type="checkbox"
                  checked={!hidden.has(c.value)}
                  onChange={(e) => {
                    const next = new Set(hidden);
                    if (e.target.checked) next.delete(c.value);
                    else next.add(c.value);
                    onHiddenChange(next);
                  }}
                />
                {logCategoryLabel(c.value, categories)}
              </label>
            ),
          )}
          {onPowerFilterChange && (
            <>
              <hr className={styles.menuDivider} />
              <PowerFilterMenu
                filter={powerFilter}
                onChange={onPowerFilterChange}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
  if (variant === "inline") return toolbar;
  // 卓ヘッダのすぐ下に固定するバー（中身はページと同じ幅にそろえる）
  return (
    <div className={styles.toolbarBar}>
      {toolbar}
      {children}
    </div>
  );
};

/**
 * フィルタの国の項目。
 * OR はチェックした国のどれかが発言者の発言を出し（最初は全部チェック）、
 * AND はチェックした国が全員関わる（発言者か宛先の）発言だけを出す（最初は全部外す）
 */
const PowerFilterMenu = ({
  filter,
  onChange,
}: {
  filter: PowerFilter;
  onChange: (filter: PowerFilter) => void;
}) => {
  const and = filter.mode === "and";
  const next: PowerFilterMode = and ? "or" : "and";
  return (
    <>
      {/* 「OR ─◯ AND」のスイッチ。押すたびに切り替える（つまみが右なら AND） */}
      <button
        type="button"
        role="switch"
        aria-checked={and}
        aria-label="AND で絞り込む"
        className={styles.modeSwitch}
        data-mode={filter.mode}
        // 切り替えたら選び直す（OR は全部チェック、AND は全部外した状態から）
        onClick={() => onChange({ ...NO_POWER_FILTER, mode: next })}
      >
        <span
          className={styles.modeLabel}
          data-active={!and}
          aria-hidden="true"
        >
          OR
        </span>
        <span className={styles.modeTrack} aria-hidden="true">
          <span className={styles.modeKnob} />
        </span>
        <span className={styles.modeLabel} data-active={and} aria-hidden="true">
          AND
        </span>
      </button>
      {/* どちらのときも、いまの絞り込み方の説明を出す（切り替えてもメニューの幅が変わらないように） */}
      <p className={styles.menuNote}>
        {and
          ? "選んだ国が全員関わる発言だけを出します"
          : "選んだ国のどれかが発言者の発言を出します"}
      </p>
      <div className={styles.menuGrid}>
        {SENDER_FILTER_KEYS.map((key) => {
          // 管理人は密談の宛先にならないので、AND では選べない
          const disabled = and && key === "admin";
          const checked = and
            ? key !== "admin" && filter.included.has(key)
            : !filter.hidden.has(key);
          return (
            <label
              key={key}
              className={`${styles.menuItem} ${disabled ? styles.menuItemDisabled : ""}`}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={(e) => {
                  if (and) {
                    if (key === "admin") return;
                    const next = new Set(filter.included);
                    if (e.target.checked) next.add(key);
                    else next.delete(key);
                    onChange({ ...filter, included: next });
                  } else {
                    const next = new Set(filter.hidden);
                    if (e.target.checked) next.delete(key);
                    else next.add(key);
                    onChange({ ...filter, hidden: next });
                  }
                }}
              />
              {key === "admin" ? "管理人" : POWER_LABELS[key]}
            </label>
          );
        })}
      </div>
    </>
  );
};

const ToolButton = ({
  label,
  title,
  active,
  disabled = false,
  expanded,
  controls,
  onClick,
  children,
}: {
  label: string;
  title: string;
  active: boolean;
  disabled?: boolean;
  expanded: boolean;
  controls: string | undefined;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    className={`${styles.toolButton} ${active ? styles.toolButtonActive : ""}`}
    aria-label={label}
    title={title}
    aria-pressed={active}
    aria-expanded={expanded}
    aria-controls={controls}
    disabled={disabled}
    onClick={onClick}
  >
    {children}
  </button>
);

const Svg = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

const EyeIcon = () => (
  <Svg>
    <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" fill="currentColor" />
  </Svg>
);

const FilterIcon = () => (
  <Svg>
    <path d="M3 4.5h18l-7 8.2v6.3l-4 1.5v-7.8z" />
  </Svg>
);
