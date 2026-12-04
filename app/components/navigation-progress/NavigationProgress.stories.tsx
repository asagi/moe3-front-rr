import type { Meta, StoryObj } from "@storybook/react-vite";

import { NavigationProgressBar } from "./NavigationProgress";

const meta = {
  title: "Components/NavigationProgress",
  component: NavigationProgressBar,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  // 実際はサイトヘッダの入れ物の下端に出すので、ヘッダの代わりの箱を置く
  decorators: [
    (Story) => (
      <div className="relative h-12 border-b border-gray-200 bg-white">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NavigationProgressBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 読み込み中（90% に向かって伸びていく） */
export const Loading: Story = {
  args: { phase: "loading" },
};
