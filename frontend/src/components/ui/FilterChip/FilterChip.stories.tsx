import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useId } from "react";
import { useArgs } from "storybook/preview-api";
import { FilterChip } from "./FilterChip";

const meta: Meta<typeof FilterChip> = {
  title: "UI/FilterChip",
  component: FilterChip,
  tags: ["autodocs"],
  args: { name: "group", value: "All", children: "All", icon: "◉", checked: true },
  render: function Example(args) {
    const id = useId();
    const [{ checked }, updateArgs] = useArgs();
    return (
      <fieldset className="flex flex-wrap gap-1.5">
        <legend className="mb-3 type-action">Filter colors</legend>
        <FilterChip
          {...args}
          name={id}
          checked={!!checked}
          onChange={() => updateArgs({ checked: true })}
        />
        <FilterChip
          icon="◆"
          name={id}
          value="Accents"
          checked={!checked}
          onChange={() => updateArgs({ checked: false })}
        >
          Accents
        </FilterChip>
      </fieldset>
    );
  },
};
type Story = StoryObj<typeof meta>;
export const Selected: Story = {};
export const Unselected: Story = { args: { checked: false } };
export const Disabled: Story = { args: { checked: false, disabled: true } };

export default meta;
