import type { ReactNode } from "react";

export interface GuideFigureProps {
  /** 画像のパス（public/ からの絶対パス） */
  src: string;
  /** 表示する幅と高さ（CSS ピクセル。画像は 2 倍の解像度で撮ってある）。縦横比の確保にも使う */
  width: number;
  height: number;
  alt: string;
  caption?: ReactNode;
  /** これより広くは出さない（縦長の画面写真を小さめに出すため）。省略すると width */
  maxWidth?: number;
}

/** 操作方法・ルール解説の図（画面写真と地図）と、その説明 */
export const GuideFigure = ({
  src,
  width,
  height,
  alt,
  caption,
  maxWidth = width,
}: GuideFigureProps) => (
  <figure className="my-5">
    <img
      src={src}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
      style={{ maxWidth }}
      className="mx-auto block h-auto w-full rounded-lg ring-1 ring-black/10"
    />
    {caption && (
      <figcaption className="mx-auto mt-2 max-w-100 text-center text-xs leading-relaxed text-gray-500">
        {caption}
      </figcaption>
    )}
  </figure>
);
