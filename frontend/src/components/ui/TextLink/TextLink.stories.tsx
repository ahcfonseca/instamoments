import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TextLink } from "./TextLink";

const meta = {
  title: "UI/TextLink",
  component: TextLink,
  tags: ["autodocs"],
  args: { href: "/", children: "Back to home" },
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta<typeof TextLink>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
