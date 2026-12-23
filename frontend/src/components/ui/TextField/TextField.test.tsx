import { render, screen } from "@testing-library/react";
import { TextField } from "./TextField";

test("associates the error with its own input and preserves the hint after recovery", () => {
  const fields = (error: string) => (
    <>
      <p id="hint">Use email.</p>
      <TextField label="First" aria-describedby="hint" error={error} />
      <TextField label="Second" />
    </>
  );
  const { rerender } = render(fields("Invalid."));
  const first = screen.getByRole("textbox", { name: "First" });
  expect(first).toBeInvalid();
  expect(first).toHaveAccessibleDescription("Use email. Invalid.");
  expect(screen.getByRole("textbox", { name: "Second" })).toBeValid();
  rerender(fields(""));
  expect(first).toBeValid();
  expect(first).toHaveAccessibleDescription("Use email.");
});
