import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Palette } from "./Palette";

const meta = { title: "Foundations", parameters: { layout: "padded" } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const samples = [
  ["Display", "type-display", "Moments"],
  ["Editorial", "type-editorial", "Your feed"],
  ["Title", "type-title", "Create a post"],
  ["Subtitle", "type-subtitle", "Recent moments"],
  ["Body", "type-body", "A walk along the coast at sunrise."],
  ["Action", "type-action", "Create account"],
  ["Caption", "type-caption", "Published 2 hours ago"],
  ["Index", "type-index", "EXPLORE"],
];

const corners = [
  ["Track", 4, "rounded-track"],
  ["Control", 8, "rounded-control"],
  ["Nav", 9, "rounded-nav"],
  ["Card", 12, "rounded-card"],
  ["Confirm", 16, "rounded-confirm"],
  ["Dialog", 20, "rounded-dialog"],
  ["Chip", 22, "rounded-chip"],
] as const;

export const Colors: Story = { render: () => <Palette /> };
export const Typography: Story = {
  render: () => (
    <div className="max-w-4xl">
      <dl className="divide-y divide-rule">
        {samples.map(([label, style, sample]) => (
          <div
            key={label}
            className="grid items-baseline gap-2 py-4 sm:grid-cols-[10rem_1fr]"
          >
            <dt className="type-caption text-muted">{label}</dt>
            <dd className={`min-w-0 wrap-anywhere ${style}`}>{sample}</dd>
          </div>
        ))}
      </dl>
    </div>
  ),
};
export const Geometry: Story = {
  render: () => (
    <div className="max-w-4xl">
      <h2 className="type-action mb-4">Corner radii</h2>
      <ul className="flex flex-wrap gap-6">
        {corners.map(([name, size, style]) => (
          <li key={name} className="type-caption">
            <div
              className={`mb-2 h-14 w-20 border border-control-border bg-paper ${style}`}
            />
            {name} · {size}px
          </li>
        ))}
      </ul>
      <h2 className="type-action mt-8 mb-4">Spacing</h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[0, 4, 8, 12, 16, 20, 24, 28, 32, 40, 44, 48, 56, 64, 72, 80].map((size) => (
          <li key={size} className="type-caption">
            <div
              className="mb-2 h-2 bg-accent"
              style={{ width: `calc(var(--spacing) * ${size / 4})` }}
            />
            {size}px
          </li>
        ))}
      </ul>
    </div>
  ),
};
