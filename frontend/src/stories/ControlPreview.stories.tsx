import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ControlPreview } from "./ControlPreview";

const meta = { title: "Examples/Controls", component: ControlPreview } satisfies Meta<
  typeof ControlPreview
>;
export default meta;
export const Interactive: StoryObj<typeof meta> = {};
