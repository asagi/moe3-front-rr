import { Link } from "react-router";

const pagerLink =
  "rounded-full px-4 py-2 text-sm leading-none font-bold text-gray-700 shadow-[inset_0_0_0_1px_rgb(0_0_0_/_0.15)] hover:bg-white";

export interface GamePagerProps {
  page: number;
  totalPages: number;
}

/** 卓一覧のページ送り（1 ページに収まるときは出さない） */
export const GamePager = ({ page, totalPages }: GamePagerProps) => {
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label="ページ送り"
      className="flex items-center justify-center gap-4"
    >
      {page > 1 ? (
        <Link to={`?page=${page - 1}`} className={pagerLink}>
          前へ
        </Link>
      ) : (
        <span className={`${pagerLink} invisible`} aria-hidden>
          前へ
        </span>
      )}
      <span className="text-sm text-gray-600">
        {page} / {totalPages}
      </span>
      {page < totalPages ? (
        <Link to={`?page=${page + 1}`} className={pagerLink}>
          次へ
        </Link>
      ) : (
        <span className={`${pagerLink} invisible`} aria-hidden>
          次へ
        </span>
      )}
    </nav>
  );
};

/** ?page= を 1 以上の整数として読む（不正な値は 1 ページ目） */
export const parsePage = (value: string | null) => {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
};
