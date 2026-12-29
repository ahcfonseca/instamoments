import { act, fireEvent, render, screen } from "@testing-library/react";
import { loginAction } from "../../actions/login.action";
import { LoginForm } from "./LoginForm";

jest.mock("../../actions/login.action", () => ({ loginAction: jest.fn() }));
const signIn = jest.mocked(loginAction);

beforeEach(() => {
  signIn.mockReset();
  render(<LoginForm />);
});

function submit() {
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "Alex@Example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: " Short " } });
  const button = screen.getByRole("button", { name: "Sign in" });
  fireEvent.click(button);
  return button;
}

test("validates empty fields before calling the server", () => {
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
    "Enter your email address.",
  );
  expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(
    "Enter your password.",
  );
  expect(signIn).not.toHaveBeenCalled();
});

test("prevents duplicate submissions and allows corrections", async () => {
  let finish!: (message: string) => void;
  signIn.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const button = submit();
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(signIn).toHaveBeenCalledTimes(1);
  expect(signIn).toHaveBeenCalledWith({ email: "alex@example.com", password: " Short " });
  await act(async () => finish("Invalid email or password."));
  expect(screen.getByRole("alert")).toHaveTextContent("Invalid email or password.");
  expect(button).toBeEnabled();
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "changed" } });
  expect(screen.queryByRole("alert")).toBeNull();
});

test("allows a retry after a connection error", async () => {
  signIn.mockRejectedValueOnce(new Error("offline"));
  const button = submit();
  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to reach");
  expect(button).toBeEnabled();
});
