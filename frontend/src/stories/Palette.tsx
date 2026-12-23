"use client";
import { useState } from "react";
import { FilterChip } from "@/components/ui/FilterChip";

const swatches = [
  ["Canvas", "bg-canvas"],
  ["Paper", "bg-paper"],
  ["Ink", "bg-ink"],
  ["Muted", "bg-muted"],
  ["Rule", "bg-rule"],
  ["Control border", "bg-control-border"],
  ["Accent", "bg-accent"],
  ["Wash", "bg-wash"],
  ["Disabled", "bg-disabled"],
  ["Danger", "bg-danger"],
  ["Alert", "bg-alert"],
  ["Dark", "bg-dark"],
] as const;

const groups = ["All", "Neutrals", "Accents"] as const;
const icons = { All: "◉", Neutrals: "◐", Accents: "◆" };

export function Palette() {
  const [group, setGroup] = useState<(typeof groups)[number]>("All");
  const accents = ["Accent", "Wash", "Danger", "Alert"];
  const colors = swatches.filter(
    ([name]) => group === "All" || accents.includes(name) === (group === "Accents"),
  );
  return (
    <>
      <fieldset className="mb-5 flex flex-wrap gap-1.5">
        <legend className="sr-only">Filter colors</legend>
        {groups.map((option) => (
          <FilterChip
            key={option}
            name="palette"
            value={option}
            icon={icons[option]}
            checked={group === option}
            onChange={() => setGroup(option)}
          >
            {option}
          </FilterChip>
        ))}
      </fieldset>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {colors.map(([name, style]) => (
          <li key={name} className="type-action">
            <div
              className={["mb-2 h-20 rounded-control border border-rule", style].join(
                " ",
              )}
            />
            {name}
          </li>
        ))}
      </ul>
    </>
  );
}
