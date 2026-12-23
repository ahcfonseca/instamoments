import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Palette } from "./Palette";

test("keyboard navigation selects one color group and All restores every swatch", async () => {
  const user = userEvent.setup();
  render(<Palette />);
  const all = screen.getByRole("radio", { name: "All" });
  expect(all).toBeChecked();
  await user.tab();
  expect(all).toHaveFocus();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("radio", { name: "Neutrals" })).toBeChecked();
  expect(all).not.toBeChecked();
  expect(screen.queryByText("Accent")).not.toBeInTheDocument();
  await user.click(all);
  expect(screen.getAllByRole("listitem")).toHaveLength(12);
});
