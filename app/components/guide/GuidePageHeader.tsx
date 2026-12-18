import type { ReactNode } from "react";

export interface GuidePageHeaderProps {
  /** ページの種類（タイトルの上に小さく出す。「はじめての方へ」など） */
  eyebrow: string;
  title: string;
  /** タイトルの下の説明 */
  lead: ReactNode;
  /** 目次（節のカードの id と見出し） */
  contents: ReadonlyArray<readonly [id: string, label: string]>;
}

/**
 * 操作方法・ルール解説の冒頭（タイトル・説明・目次）。
 * タイトルと説明は左に揃え、目次は白い枠に番号付きで並べる（狭い画面は 1 列、広い画面は 2 列）
 */
export const GuidePageHeader = ({
  eyebrow,
  title,
  lead,
  contents,
}: GuidePageHeaderProps) => (
  <header className="mx-auto mb-8 max-w-160 px-4">
    <p className="text-xs font-bold tracking-wider text-brand">{eyebrow}</p>
    <h1 className="mt-1 text-2xl font-bold text-gray-900">{title}</h1>
    <span
      aria-hidden="true"
      className="mt-3 block h-1 w-10 rounded-full bg-brand"
    />
    <p className="mt-4 text-sm leading-relaxed text-gray-700">{lead}</p>
    <nav
      aria-labelledby="guide-contents-title"
      className="mt-6 rounded-xl bg-white px-5 py-4 shadow-sm ring-1 ring-black/5"
    >
      <h2 id="guide-contents-title" className="text-xs font-bold text-gray-500">
        目次
      </h2>
      <ol className="mt-2 grid gap-x-6 sm:grid-cols-2">
        {contents.map(([id, label], i) => (
          // 最後の行の下には線を引かない（2 列のときは、最後の行が 2 つ並ぶこともある）
          <li
            key={id}
            className="last:[&>a]:border-b-0 sm:[&:nth-last-child(2):nth-child(odd)>a]:border-b-0"
          >
            <a
              href={`#${id}`}
              className="group flex items-center gap-3 border-b border-gray-100 py-2 text-sm font-semibold text-gray-800 hover:text-brand"
            >
              <span
                aria-hidden="true"
                className="w-5 shrink-0 text-xs font-bold text-brand/60 tabular-nums group-hover:text-brand"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="flex-1">{label}</span>
              <span
                aria-hidden="true"
                className="text-gray-300 group-hover:text-brand"
              >
                ›
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  </header>
);
