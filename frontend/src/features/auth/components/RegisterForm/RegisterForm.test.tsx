import { act, fireEvent, render, screen } from "@testing-library/react";
import { registerAction } from "../../actions/register.actions";
import { RegisterForm } from "./RegisterForm";

jest.mock("../../actions/register.actions", () => ({ registerAction: jest.fn() }));
const register = jest.mocked(registerAction);
beforeEach(() => {
  register.mockReset();
});

function fillForm() {
  render(<RegisterForm />);
  for (const [label, value] of Object.entries({
    Name: " Luna Silva ",
    Username: "Luna.Photo",
    Email: "Luna@example.com",
    Password: "Synthetic password 123!",
  })) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  return screen.getByRole("button", { name: "Create account" });
}

test("shows required messages on submit and revalidates only the edited field", () => {
  render(<RegisterForm />);
  const username = screen.getByLabelText("Username");
  const change = (value: string) => fireEvent.change(username, { target: { value } });
  change("ab");
  expect(screen.queryByRole("alert")).toBeNull();
  change("");
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
  expect(screen.getByLabelText("Name")).toHaveAccessibleDescription("Enter your name.");
  expect(username).toHaveAccessibleDescription("Choose a username.");
  expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
    "Enter your email address.",
  );
  expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(
    "Create a password.",
  );
  change("ab");
  expect(username).toHaveAccessibleDescription("Use at least 3 characters.");
  change("alex");
  expect(username).not.toHaveAccessibleDescription();
  expect(screen.getAllByRole("alert")).toHaveLength(3);
  expect(register).not.toHaveBeenCalled();
});

test("locks the form during submission and confirms the returned username", async () => {
  let finish!: () => void;
  register.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = () => resolve({ success: true, username: "luna.photo" });
      }),
  );
  const button = fillForm();
  fireEvent.click(button);
  expect(button).toBeDisabled();
  expect(button).toHaveTextContent("Creating account...");
  expect(screen.getByLabelText("Email")).toBeDisabled();
  fireEvent.click(button);
  expect(register).toHaveBeenCalledTimes(1);
  expect(register).toHaveBeenCalledWith(
    expect.objectContaining({
      username: "luna.photo",
      email: "luna@example.com",
      displayName: "Luna Silva",
    }),
  );
  await act(async () => {
    finish();
  });
  expect(screen.getByRole("status")).toHaveTextContent("@luna.photo");
  expect(screen.queryByLabelText("Password")).toBeNull();
});

test("allows correction after a rejected registration", async () => {
  const message = "Registration is unavailable with these details.";
  register.mockResolvedValueOnce({ success: false, message });
  const button = fillForm();
  fireEvent.click(button);
  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(button).toBeEnabled();
  fireEvent.change(screen.getByLabelText("Username"), { target: { value: "luna2" } });
  expect(screen.queryByRole("alert")).toBeNull();
});

test("offers a retry when the server action cannot be reached", async () => {
  register.mockRejectedValueOnce(new Error("Connection failed"));
  const button = fillForm();
  fireEvent.click(button);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Unable to reach the server",
  );
  expect(button).toBeEnabled();
});
