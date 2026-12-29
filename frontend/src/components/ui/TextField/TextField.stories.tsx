import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TextField } from "./TextField";

const meta: Meta<typeof TextField> = {
  title: "UI/TextField",
  component: TextField,
  tags: ["autodocs"],
  args: { label: "Email address", type: "email", placeholder: "you@example.com" },
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
};
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const ReservedErrorSpace: Story = { args: { reserveErrorSpace: true } };
export const Error: Story = {
  args: { error: "Enter a valid email address.", defaultValue: "alex@" },
};
export const Disabled: Story = { args: { disabled: true } };

export default meta;
