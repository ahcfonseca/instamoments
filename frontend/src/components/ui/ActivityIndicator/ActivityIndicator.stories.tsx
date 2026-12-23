import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ActivityIndicator } from "./ActivityIndicator";

const meta: Meta<typeof ActivityIndicator> = {
  title: "UI/ActivityIndicator",
  component: ActivityIndicator,
  tags: ["autodocs"],
  args: { unread: true, children: "Mina liked your photo." },
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
};
type Story = StoryObj<typeof meta>;
export const Unread: Story = {};
export const Read: Story = { args: { unread: false } };

export default meta;
