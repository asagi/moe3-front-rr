import type { PowerCode } from "~/lib/game";
import type { ResultOrder } from "~/lib/orders";
import type { ArrowOrder } from "~/lib/result-map";
import styles from "./OrderArrows.module.css";
import { UNIT_CENTERS } from "./unitCenters";

/** 地図の画像の大きさ（Board.module.css の --board-width / --board-height） */
const BOARD_WIDTH = 660;
const BOARD_HEIGHT = 600;

/** 国の色（地図のユニットと同じ。Board.module.css の .xxx-unit） */
const POWER_COLORS: Record<PowerCode, string> = {
  a: "#f0384a",
  e: "#3b82f6",
  f: "#06c8e0",
  g: "#8e939b",
  i: "#2fd05a",
  r: "#ffffff",
  t: "#ffd60a",
};

/** 線の太さ・矢じり・矢印の端をユニットから離す距離（地図の画像の座標系） */
const STROKE = 3;
const HEAD_LENGTH = 11;
const HEAD_WIDTH = 9;
/** 矢印の始点・終点をユニットの中心からずらす距離（ユニットの絵に重ならないように） */
const UNIT_GAP = 9;
/** 維持の支援で、支援されるユニットを囲む輪の半径と太さ */
const HOLD_RING_RADIUS = UNIT_GAP + 6;
const HOLD_RING_WIDTH = 2.5;

type Point = readonly [number, number];

const centerOf = (location: string | undefined): Point | null =>
  location ? (UNIT_CENTERS[location.split("_")[0]] ?? null) : null;

/** a から b へ、両端を詰めた線分 */
const shorten = (a: Point, b: Point, startGap: number, endGap: number) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy);
  if (length <= startGap + endGap) return null;
  const ux = dx / length;
  const uy = dy / length;
  return {
    from: [a[0] + ux * startGap, a[1] + uy * startGap] as Point,
    to: [b[0] - ux * endGap, b[1] - uy * endGap] as Point,
    ux,
    uy,
  };
};

const midpoint = (a: Point, b: Point): Point => [
  (a[0] + b[0]) / 2,
  (a[1] + b[1]) / 2,
];

/** 濃く描く命令か（失敗・カット・敗退など、faint を付けたものは薄く描く） */
const succeeded = (order: ArrowOrder) =>
  order.faint !== undefined
    ? !order.faint
    : order.status === "success" || order.status === "valid";

/** 線（下に白い縁取りを敷いて、地図の上でも見えるようにする） */
const Line = ({
  from,
  to,
  color,
  dash,
  width = STROKE,
  stripe = false,
}: {
  from: Point;
  to: Point;
  color: string;
  dash?: string;
  width?: number;
  /** 線の中央に暗い筋を通す（二重線。撤退の矢印を移動と見分けるため） */
  stripe?: boolean;
}) => (
  <>
    <line
      x1={from[0]}
      y1={from[1]}
      x2={to[0]}
      y2={to[1]}
      stroke="#1f2937"
      strokeWidth={width + 2}
      strokeDasharray={dash}
      strokeLinecap="round"
    />
    <line
      x1={from[0]}
      y1={from[1]}
      x2={to[0]}
      y2={to[1]}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeLinecap="round"
    />
    {stripe && (
      <line
        x1={from[0]}
        y1={from[1]}
        x2={to[0]}
        y2={to[1]}
        stroke="#1f2937"
        strokeWidth={width / 3}
        strokeDasharray={dash}
        strokeLinecap="round"
      />
    )}
  </>
);

/** 矢じり（to の位置に、向き ux, uy の三角形） */
const Head = ({
  to,
  ux,
  uy,
  color,
}: {
  to: Point;
  ux: number;
  uy: number;
  color: string;
}) => {
  const baseX = to[0] - ux * HEAD_LENGTH;
  const baseY = to[1] - uy * HEAD_LENGTH;
  const px = -uy * (HEAD_WIDTH / 2);
  const py = ux * (HEAD_WIDTH / 2);
  const points = [
    [to[0], to[1]],
    [baseX + px, baseY + py],
    [baseX - px, baseY - py],
  ]
    .map((p) => p.join(","))
    .join(" ");
  return (
    <polygon
      points={points}
      fill={color}
      stroke="#1f2937"
      strokeWidth={1}
      strokeLinejoin="round"
    />
  );
};

/** 移動・撤退の矢印 */
const MoveArrow = ({
  order,
  color,
  dash,
  retreat = false,
}: {
  order: ResultOrder;
  color: string;
  dash?: string;
  /** 撤退の矢印（線を太い二重線にして、移動の矢印と見分ける） */
  retreat?: boolean;
}) => {
  const from = centerOf(order.location);
  const to = centerOf(order.dest);
  if (!from || !to) return null;
  const seg = shorten(from, to, UNIT_GAP, UNIT_GAP);
  if (!seg) return null;
  // 線は矢じりの手前で止める
  const lineEnd: Point = [
    seg.to[0] - seg.ux * (HEAD_LENGTH - 2),
    seg.to[1] - seg.uy * (HEAD_LENGTH - 2),
  ];
  return (
    <g>
      <Line
        from={seg.from}
        to={lineEnd}
        color={color}
        dash={dash}
        width={retreat ? STROKE * 2 : STROKE}
        stripe={retreat}
      />
      <Head to={seg.to} ux={seg.ux} uy={seg.uy} color={color} />
    </g>
  );
};

/** 支援・輸送の線（支援する側から、支援される移動の途中か、支援されるユニットへ） */
const SupportLine = ({
  order,
  color,
  dash,
  width,
}: {
  order: ResultOrder;
  color: string;
  dash: string;
  width?: number;
}) => {
  const from = centerOf(order.location);
  const target = centerOf(order.target_location);
  if (!from || !target) return null;
  const targetDest = centerOf(order.target_dest);
  if (targetDest) {
    // 移動の支援・輸送：支援される移動の矢印の途中へ
    const seg = shorten(from, midpoint(target, targetDest), UNIT_GAP, 0);
    if (!seg) return null;
    return (
      <g>
        <Line
          from={seg.from}
          to={seg.to}
          color={color}
          dash={dash}
          width={width}
        />
        <circle
          cx={seg.to[0]}
          cy={seg.to[1]}
          r={3}
          fill={color}
          stroke="#1f2937"
        />
      </g>
    );
  }
  // 維持の支援：支援されるユニットへ引き、先に輪を付ける（線と同じく黒く縁取る）
  const seg = shorten(from, target, UNIT_GAP, HOLD_RING_RADIUS);
  if (!seg) return null;
  return (
    <g>
      <Line
        from={seg.from}
        to={seg.to}
        color={color}
        dash={dash}
        width={width}
      />
      <circle
        cx={target[0]}
        cy={target[1]}
        r={HOLD_RING_RADIUS}
        fill="none"
        stroke="#1f2937"
        strokeWidth={HOLD_RING_WIDTH + 2}
      />
      <circle
        cx={target[0]}
        cy={target[1]}
        r={HOLD_RING_RADIUS}
        fill="none"
        stroke={color}
        strokeWidth={HOLD_RING_WIDTH}
      />
    </g>
  );
};

const OrderShape = ({ order }: { order: ResultOrder }) => {
  const color = POWER_COLORS[order.power];
  switch (order.order_kind) {
    case "move":
      // 輸送経由の移動は、線を点線にして海路と分かるようにする
      return (
        <MoveArrow
          order={order}
          color={color}
          dash={order.via_convoy ? "2 6" : undefined}
        />
      );
    case "retreat":
      // 撤退は二重線（線種は移動・海路・支援・輸送の区別に使っているので、太さと筋で見分ける）
      return <MoveArrow order={order} color={color} retreat />;
    case "support":
      return <SupportLine order={order} color={color} dash="7 5" />;
    case "convoy":
      return <SupportLine order={order} color={color} dash="2 5" width={2} />;
    default:
      // 維持・増設・解体は描かない
      return null;
  }
};

export interface OrderArrowsProps {
  /** 描く命令（行軍と撤退の結果と、命令画面で編集中の命令） */
  orders: ArrowOrder[];
}

/**
 * 命令の矢印（移動は矢印、撤退は二重線の矢印、支援は破線、輸送は点線）。地図全体に重ねる。
 * 色は命令を出した国の色。失敗した命令（失敗・カット・敗退など）は薄く描く
 */
export const OrderArrows = ({ orders }: OrderArrowsProps) => {
  // 薄いもの（失敗）を先に、成功したものをあとに描いて、成功したものを上に重ねる。
  // 同じ濃さの中では、支援・輸送の線を先に、移動・撤退の矢印をあとに描く（矢印が線に隠れないように）
  const isArrow = (o: ArrowOrder) =>
    o.order_kind === "move" || o.order_kind === "retreat";
  const rank = (o: ArrowOrder) =>
    Number(succeeded(o)) * 2 + Number(isArrow(o));
  const sorted = [...orders].sort((a, b) => rank(a) - rank(b));
  return (
    <svg
      viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
      className={styles.arrows}
      aria-hidden="true"
    >
      {sorted.map((order, i) => (
        <g
          key={`${order.order_kind}-${order.location}-${i}`}
          opacity={succeeded(order) ? 0.95 : 0.4}
        >
          <OrderShape order={order} />
        </g>
      ))}
    </svg>
  );
};

export interface OrderArrowsOverlayProps extends OrderArrowsProps {
  /** 矢印を出しているか */
  visible: boolean;
  onVisibleChange: (visible: boolean) => void;
}

/**
 * 地図に重ねる命令の矢印と、その表示・非表示を切り替えるボタン（地図の左下）。
 * 描く命令がなければ何も出さない
 */
export const OrderArrowsOverlay = ({
  orders,
  visible,
  onVisibleChange,
}: OrderArrowsOverlayProps) => {
  if (orders.length === 0) return null;
  return (
    <>
      {visible && <OrderArrows orders={orders} />}
      <button
        type="button"
        className={styles.toggle}
        aria-pressed={visible}
        onClick={() => onVisibleChange(!visible)}
      >
        矢印
      </button>
    </>
  );
};
