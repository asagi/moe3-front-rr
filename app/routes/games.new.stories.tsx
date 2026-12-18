import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router";

import { expect, fn, userEvent, within } from "storybook/test";

import { GameCreateConfirm } from "~/components/game-create/GameCreateConfirm";
import { GameCreateForm } from "~/components/game-create/GameCreateForm";
import { Header } from "~/components/header/Header";
import { DEFAULT_GAME_FORM_VALUES, type GameFormValues } from "~/lib/game-form";

const TODAY = "2026-12-18";

/**
 * 新規卓作成ページ（/games/new）を丸ごと（サイトヘッダ・入力フォーム・確認画面）。
 * 入力と確認の切り替えは app/routes/games.new.tsx と同じ（ルートはローダー・action を使うので、ここでは使えない）。
 * 「この内容で作成する」は onCreate を呼ぶだけ
 */
const GamesNewPage = ({
  initialValues,
  initialStep,
  onCreate,
}: {
  initialValues: GameFormValues;
  initialStep: "input" | "confirm";
  onCreate?: (values: GameFormValues) => void;
}) => {
  const [step, setStep] = useState(initialStep);
  const [values, setValues] = useState(initialValues);

  return (
    <MemoryRouter initialEntries={["/games/new"]}>
      <div className="app-frame">
        <div className="sticky top-0 z-30">
          <Header
            user={{ name: "asagi", avatarUrl: null }}
            onLogin={fn()}
            onHome={fn()}
            onMyPage={fn()}
            onLogout={fn()}
          />
        </div>
        <main className="flex flex-col items-center justify-center pt-0 pb-4">
          <div className="flex w-full max-w-4xl flex-col gap-6 px-4 py-6">
            <h2 className="text-xl font-bold">
              {step === "input" ? "新規卓作成" : "募集内容の確認"}
            </h2>
            {step === "input" ? (
              <GameCreateForm
                defaultValues={values}
                today={TODAY}
                onConfirm={(confirmed) => {
                  setValues(confirmed);
                  setStep("confirm");
                }}
              />
            ) : (
              <GameCreateConfirm
                values={values}
                onBack={() => setStep("input")}
                onCreate={() => onCreate?.(values)}
              />
            )}
          </div>
        </main>
      </div>
    </MemoryRouter>
  );
};

const FILLED: GameFormValues = {
  ...DEFAULT_GAME_FORM_VALUES,
  startDate: "2026-12-20",
  firstPeriodHour: "21",
  requestedPower: "f",
  comment:
    "初心者歓迎です！ルールが分からないところは、オープンチャンネルで気軽に聞いてください。\n平日の夜にのんびり進めたいので、命令は期限ぎりぎりでも大丈夫です。",
};

const meta = {
  title: "Pages/GamesNew",
  component: GamesNewPage,
  parameters: { layout: "fullscreen" },
  args: {
    initialValues: DEFAULT_GAME_FORM_VALUES,
    initialStep: "input",
    onCreate: fn(),
  },
} satisfies Meta<typeof GamesNewPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 開いたところ（何も入れていない） */
export const Empty: Story = {};

/** 入力済み（コメントあり） */
export const Filled: Story = {
  args: { initialValues: FILLED },
};

/** コメントが 500 文字を超えている（確認へ進めない） */
export const CommentTooLong: Story = {
  args: { initialValues: { ...FILLED, comment: "あ".repeat(520) } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "確認へ進む" }));
    await expect(
      canvas.getByText("コメントは 500 文字以内で入力してください"),
    ).toBeInTheDocument();
  },
};

/** 確認画面（コメントは改行したまま出す） */
export const Confirm: Story = {
  args: { initialValues: FILLED, initialStep: "confirm" },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/初心者歓迎です！/)).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "この内容で作成する" }));
    await expect(args.onCreate).toHaveBeenCalled();
  },
};

/** 確認画面（コメントなし） */
export const ConfirmNoComment: Story = {
  args: { initialValues: { ...FILLED, comment: "" }, initialStep: "confirm" },
};
