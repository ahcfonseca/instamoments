import type { Preview } from "@storybook/nextjs-vite";
import { fraunces, inter } from "../src/styles/fonts";
import "../src/app/globals.css";

const preview: Preview = {
  decorators: [
    (Story) => (
      <div className={`${fraunces.variable} ${inter.variable} type-body text-ink`}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    a11y: { test: "error" },
    options: { storySort: { order: ["Foundations", "UI", "Examples"] } },
  },
};

export default preview;
