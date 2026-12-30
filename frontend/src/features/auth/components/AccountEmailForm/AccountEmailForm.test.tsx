import { fireEvent, render, screen } from "@testing-library/react";
import {
  requestReset,
  changePassword,
  confirmEmail,
} from "../../actions/account-email.actions";
import { AccountEmailForm } from "./AccountEmailForm";
jest.mock("../../actions/account-email.actions", () => ({
  requestReset: jest.fn(),
  changePassword: jest.fn(),
  confirmEmail: jest.fn(),
}));
it("acknowledges recovery without confirming an account", async () => {
  jest.mocked(requestReset).mockResolvedValue(true);
  render(<AccountEmailForm mode="forgot-password" />);
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "Test@example.com" },
  });
  fireEvent.click(screen.getByRole("button"));
  expect(await screen.findByRole("status")).toHaveTextContent("If an account exists");
  expect(requestReset).toHaveBeenCalledWith("test@example.com");
});
it("requires explicit confirmation and clears the fragment", async () => {
  window.location.hash = "token=sample";
  jest.mocked(confirmEmail).mockResolvedValue(true);
  render(<AccountEmailForm mode="verify-email" />);
  expect(confirmEmail).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button"));
  expect(await screen.findByRole("status")).toHaveTextContent("Email verified");
  expect(window.location.hash).toBe("");
});
it("preserves password spaces and offers another link on expiry", async () => {
  window.location.hash = "token=sample";
  jest.mocked(changePassword).mockResolvedValue(false);
  render(<AccountEmailForm mode="reset-password" />);
  const value = " A long synthetic password ";
  for (const field of screen.getAllByLabelText(/password/i))
    fireEvent.change(field, { target: { value } });
  fireEvent.click(screen.getByRole("button"));
  expect(await screen.findByRole("alert")).toHaveTextContent("expired");
  expect(changePassword).toHaveBeenCalledWith("sample", value);
  expect(screen.getByText("Request a new link")).toHaveAttribute(
    "href",
    "/forgot-password",
  );
});
