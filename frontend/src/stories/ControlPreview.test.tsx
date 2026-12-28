import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ControlPreview } from "./ControlPreview";

test("an invalid submission focuses the email field and a correction clears the error", async () => {
  const user = userEvent.setup();
  render(<ControlPreview />);
  const email = screen.getByRole("textbox", { name: "Email address" });
  await user.click(screen.getByRole("button", { name: "Check email" }));
  expect(email).toHaveFocus();
  expect(email).toHaveAccessibleDescription(/Enter a valid email/);
  await user.type(email, "user@local");
  await user.click(screen.getByRole("button", { name: "Check email" }));
  expect(email).toHaveAccessibleDescription(/Enter a valid email/);
  await user.clear(email);
  await user.type(email, "user@example.com");
  await user.click(screen.getByRole("button", { name: "Check email" }));
  expect(email).toBeValid();
  expect(screen.getByRole("status")).toHaveTextContent("Valid format");
});
