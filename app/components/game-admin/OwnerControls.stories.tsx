import type { Meta, StoryObj } from "@storybook/react-vite";

import { expect, fn, userEvent, within } from "storybook/test";

import { jstToMs } from "~/lib/next-update";
import { DrawProposalControl, NextUpdateForm, ProgressModeControl, StartForm } from "./OwnerControls";

const meta = {
  title: "Components/GameAdmin/OwnerControls",
  component: NextUpdateForm,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  // 通常・定時進行（開始時刻 0 時）のメインフェイズ。今は 11/27 12:00 に固定する
  args: {
    current: "2026-11-28 00:00",
    phase: "main",
    regulation: { progress_mode: "scheduled", duration_type: "normal" },
    now: jstToMs("2026-11-27 12:00"),
    submitting: false,
    previewing: false,
    error: null,
    preview: null,
    onPreview: fn(),
    onSubmit: fn(),
  },
} satisfies Meta<typeof NextUpdateForm>;

export default meta;
type Story = StoryObj<typeof meta>;

const typeDateTime = async (canvasElement: HTMLElement, value: string) => {
  const input = within(canvasElement).getByLabelText(/^新しい/);
  await userEvent.clear(input);
  await userEvent.type(input, value);
};

/** 次回更新時刻：延長する（押すとまず試算する） */
export const NextUpdate: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    // 変えていないうちは押せない
    await expect(canvas.getByRole("button", { name: "延長する" })).toBeDisabled();
    await typeDateTime(canvasElement, "2026-11-29T00:00");
    await userEvent.click(canvas.getByRole("button", { name: "延長する" }));
    await expect(args.onPreview).toHaveBeenCalledWith("2026-11-29 00:00");
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

/** 次回更新時刻：前倒しもできる（ボタンの文言が変わる） */
export const NextUpdateAdvance: Story = {
  play: async ({ canvasElement }) => {
    await typeDateTime(canvasElement, "2026-11-27T21:00");
    await expect(within(canvasElement).getByRole("button", { name: "前倒しする" })).toBeEnabled();
  },
};

/** 次回更新時刻：今から 30 分以内は選べない */
export const NextUpdateTooSoon: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await typeDateTime(canvasElement, "2026-11-27T12:30");
    await expect(canvas.getByText("今から 30 分より後を指定してください")).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "前倒しする" })).toBeDisabled();
  },
};

/** 通常・定時進行：開始時刻を保ったまま、日付だけを動かす */
export const NextUpdateDayButtons: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "1 日延ばす" }));
    await expect(canvas.getByLabelText("新しい次回更新時刻")).toHaveValue("2026-11-29T00:00");
    await userEvent.click(canvas.getByRole("button", { name: "1 日早める" }));
    // 11/27 0:00 は今から 30 分より前なので、さらに早めることはできない
    await expect(canvas.getByRole("button", { name: "1 日早める" })).toBeDisabled();
  },
};

/** 確認：時刻を変えると、毎日のメインフェイズ終了時刻も変わる（通常・定時進行。その次の期限も同じ時刻） */
export const NextUpdateConfirmDailyTime: Story = {
  args: { preview: { nextUpdateAt: "2026-11-28 21:30", followingUpdateAt: "2026-11-29 21:30" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await typeDateTime(canvasElement, "2026-11-28T21:30");
    await userEvent.click(canvas.getByRole("button", { name: "延長する" }));
    const dialog = canvas.getByRole("alertdialog");
    await expect(dialog).toHaveTextContent("毎日のメインフェイズ終了時刻も 21:30 になります");
    await expect(dialog).toHaveTextContent("メインフェイズは 24 時間）");
  },
};

/**
 * 確認：日付をまたがずに前倒しすると、次のメインフェイズが短くなる（目立たせる）。
 * 時刻を引き継ぐサーバー（issues/20261206-03）より前の試算。引き継がないので、毎日のメインフェイズ終了時刻の行は出ない
 */
export const NextUpdateConfirmShortened: Story = {
  args: { preview: { nextUpdateAt: "2026-11-27 21:00", followingUpdateAt: "2026-11-28 00:00" } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await typeDateTime(canvasElement, "2026-11-27T21:00");
    await userEvent.click(canvas.getByRole("button", { name: "前倒しする" }));
    const dialog = canvas.getByRole("alertdialog");
    await expect(dialog).toHaveTextContent("メインフェイズは 3 時間で、ふだんより短くなります");
    await expect(dialog).not.toHaveTextContent("毎日のメインフェイズ終了時刻");
    await userEvent.click(within(dialog).getByRole("button", { name: "前倒しする" }));
    await expect(args.onSubmit).toHaveBeenCalledWith("2026-11-27 21:00");
  },
};

/** 確認：1 日延ばしたとき（次のメインフェイズはふだんどおり） */
export const NextUpdateConfirm: Story = {
  args: { preview: { nextUpdateAt: "2026-11-29 00:00", followingUpdateAt: "2026-11-30 00:00" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "1 日延ばす" }));
    await userEvent.click(canvas.getByRole("button", { name: "延長する" }));
    await expect(canvas.getByRole("alertdialog")).toHaveTextContent("メインフェイズは 24 時間）");
    // 時刻は変わらないので、毎日のメインフェイズ終了時刻の行は出ない
    await expect(canvas.getByRole("alertdialog")).not.toHaveTextContent("毎日のメインフェイズ終了時刻");
  },
};

/** 短期の卓のメインフェイズ：期限が 30 分以内なので前倒しできない */
export const NextUpdateShortGame: Story = {
  args: {
    current: "2026-11-27 12:20",
    regulation: { progress_mode: "scheduled", duration_type: "short" },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/前倒しできません/)).toBeInTheDocument();
    // 日付を動かす早押しは、通常・定時進行だけ
    await expect(canvas.queryByRole("button", { name: "1 日延ばす" })).not.toBeInTheDocument();
  },
};

/** 感想戦：卓を閉じる時刻として出す（その次のフェイズはない） */
export const NextUpdateDebrief: Story = {
  args: {
    phase: "debrief",
    regulation: { progress_mode: "consensus", duration_type: "short" },
    preview: { nextUpdateAt: "2026-11-27 18:00", followingUpdateAt: null },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "卓を閉じる時刻" })).toBeInTheDocument();
    await typeDateTime(canvasElement, "2026-11-27T18:00");
    await userEvent.click(canvas.getByRole("button", { name: "前倒しする" }));
    const dialog = canvas.getByRole("alertdialog");
    await expect(dialog).toHaveTextContent("この時刻に卓が閉じます");
    await expect(dialog).not.toHaveTextContent("メインフェイズ");
  },
};

/** 次回更新時刻：失敗した */
export const NextUpdateError: Story = {
  args: { error: "フェイズが進んだため変更できませんでした。画面を読み直してください。" },
};

/** 開始日時（開戦前夜）の共通の値。通常・定時進行で、今は 11/27 12:00 */
const startArgs = {
  current: "2026-11-28 00:00",
  recruiting: true,
  regulation: { progress_mode: "scheduled", duration_type: "normal" },
  now: jstToMs("2026-11-27 12:00"),
  submitting: false,
  previewing: false,
  error: null,
  preview: null,
} as const;

/** 開始日時（募集中）：開始日と更新時刻で指定する。7 人そろわなければ中止になる旨を出す */
export const StartRecruiting: Story = {
  render: () => <StartForm {...startArgs} onPreview={fn()} onSubmit={fn()} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/7 人そろわなければ/)).toBeInTheDocument();
    // 変えていないうちは押せない
    await expect(canvas.getByRole("button", { name: "延長する" })).toBeDisabled();
  },
};

/** 開始日時：更新時刻も変えると、確認の枠に毎日のメインフェイズ終了時刻と 1901 年春の期限を出す */
export const StartConfirm: Story = {
  render: () => {
    const onSubmit = fn();
    return (
      <StartForm
        {...startArgs}
        preview={{ startAt: "2026-11-29 21:00", followingUpdateAt: "2026-11-30 21:00" }}
        onPreview={fn()}
        onSubmit={onSubmit}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const date = canvas.getByLabelText("新しい開始日");
    await userEvent.clear(date);
    await userEvent.type(date, "2026-11-29");
    await userEvent.selectOptions(canvas.getByLabelText("新しい更新時刻（時）"), "21");
    await userEvent.click(canvas.getByRole("button", { name: "延長する" }));
    const dialog = canvas.getByRole("alertdialog");
    await expect(dialog).toHaveTextContent("毎日のメインフェイズ終了時刻は 21 時になります");
    await expect(dialog).toHaveTextContent("1901 年春のメインフェイズの更新日時");
    await expect(dialog).toHaveTextContent("メインフェイズは 24 時間）");
  },
};

/** 開始日時：今から 30 分以内は選べない */
export const StartTooSoon: Story = {
  render: () => <StartForm {...startArgs} onPreview={fn()} onSubmit={fn()} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const date = canvas.getByLabelText("新しい開始日");
    await userEvent.clear(date);
    await userEvent.type(date, "2026-11-27");
    await userEvent.selectOptions(canvas.getByLabelText("新しい更新時刻（時）"), "12");
    await expect(canvas.getByText("開始日時は、今から 30 分より後を指定してください")).toBeInTheDocument();
  },
};

/** 開始日時（開始待ち・短期）：中止の注意はなく、更新時刻は開始の時刻にだけ使われる */
export const StartWaitingShort: Story = {
  render: () => (
    <StartForm
      {...startArgs}
      recruiting={false}
      regulation={{ progress_mode: "scheduled", duration_type: "short" }}
      onPreview={fn()}
      onSubmit={fn()}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText(/7 人そろわなければ/)).not.toBeInTheDocument();
    await expect(canvas.getByText(/開始の時刻にだけ使われます/)).toBeInTheDocument();
  },
};

/** 和平終了：宣言していない（確認を挟んで宣言する） */
export const DrawNotProposed: Story = {
  render: () => <DrawProposalControl current={false} submitting={false} error={null} onChange={fn()} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("button", { name: "講和を撤回する" })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "講和を宣言する" }));
    await expect(canvas.getByRole("alertdialog")).toHaveTextContent("次の更新で終戦になります");
  },
};

/** 和平終了：宣言している（撤回だけ出す） */
export const DrawProposed: Story = {
  render: () => <DrawProposalControl current={true} submitting={false} error={null} onChange={fn()} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "講和を撤回する" })).toBeInTheDocument();
    await expect(canvas.queryByRole("button", { name: "講和を宣言する" })).not.toBeInTheDocument();
  },
};

/** 進行モード：定時進行（確認を挟んで切り替える） */
export const ProgressScheduled: Story = {
  render: () => <ProgressModeControl current="scheduled" submitting={false} error={null} onSwitch={fn()} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "合意進行に切り替える" }));
    await expect(canvas.getByRole("alertdialog")).toHaveTextContent("定時進行には戻せません");
  },
};

/** 進行モード：合意進行（切り替えボタンなし） */
export const ProgressConsensus: Story = {
  render: () => <ProgressModeControl current="consensus" submitting={false} error={null} onSwitch={fn()} />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("button")).not.toBeInTheDocument();
  },
};
