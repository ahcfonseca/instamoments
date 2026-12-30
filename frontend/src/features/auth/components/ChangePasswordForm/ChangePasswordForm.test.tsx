import { act, fireEvent, render, screen } from "@testing-library/react";
import { changePasswordAction } from "../../actions/change-password.action";
import { ChangePasswordForm } from "./ChangePasswordForm";

jest.mock("../../actions/change-password.action", () => ({
  changePasswordAction: jest.fn(),
}));
const change = jest.mocked(changePasswordAction);
const current = " Current synthetic password ";
const next = " Replacement synthetic password ";
beforeEach(() => {
  change.mockReset();
  render(<ChangePasswordForm />);
});
function submit(password = next, confirmation = password) {
  for (const [label, value] of [
    ["Current password", current],
    ["New password", password],
    ["Confirm new password", confirmation],
  ] as const) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  const button = screen.getByRole("button", { name: "Change password" });
  fireEvent.click(button);
  return button;
}
test("associates required field errors with all three inputs", () => {
  fireEvent.click(screen.getByRole("button"));
  for (const input of screen.getAllByLabelText(/password/i)) {
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription(/.+/);
  }
  expect(change).not.toHaveBeenCalled();
});
test.each([
  ["short", "short", "Use at least 15 characters."],
  [current, current, "Your new password must be different from your current password."],
  [next, "different", "Passwords do not match."],
])(
  "rejects invalid input before submission (case %#)",
  (password, confirmation, message) => {
    submit(password, confirmation);
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(change).not.toHaveBeenCalled();
  },
);
test("submits once, preserves spaces, omits confirmation and clears fields on success", async () => {
  let finish!: () => void;
  change.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = () => resolve({ success: true });
      }),
  );
  const button = submit();
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith({ currentPassword: current, newPassword: next });
  await act(async () => finish());
  expect(screen.getByRole("status")).toHaveTextContent(
    "Your password has been changed successfully.",
  );
  for (const input of screen.getAllByLabelText(/password/i))
    expect(input).toHaveValue("");
  expect(button).toBeEnabled();
});
test("allows corrections after reauthentication fails", async () => {
  const message = "Check your current password or sign in again.";
  change.mockResolvedValueOnce({ success: false, message });
  const button = submit();
  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(button).toBeEnabled();
  expect(screen.queryByRole("status")).toBeNull();
});
