/** @jest-environment node */
import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { cookies } from "next/headers";
import { getClient } from "@/lib/graphql/apollo-server";
import { ChangePasswordDocument } from "@/lib/graphql/generated";
import { changePasswordAction } from "./change-password.action";

jest.mock("next/headers", () => ({ cookies: jest.fn() }));
jest.mock("@/lib/graphql/apollo-server", () => ({ getClient: jest.fn() }));
const get = jest.fn();
const mutate = jest.fn();
const token = "x".repeat(43);
const input = {
  currentPassword: " Current synthetic password ",
  newPassword: " Replacement synthetic password ",
};
beforeEach(() => {
  jest.resetAllMocks();
  get.mockReturnValue({ value: token });
  (cookies as jest.Mock).mockResolvedValue({ get });
  (getClient as jest.Mock).mockReturnValue({ mutate });
});
test("forwards only the session cookie and returns no credentials", async () => {
  mutate.mockResolvedValue({ data: { changePassword: true } });
  await expect(changePasswordAction(input)).resolves.toEqual({ success: true });
  expect(get).toHaveBeenCalledWith("instamoments_session");
  expect(mutate).toHaveBeenCalledWith(
    expect.objectContaining({
      mutation: ChangePasswordDocument,
      variables: { input },
      fetchPolicy: "no-cache",
      context: expect.objectContaining({
        headers: { cookie: "instamoments_session=" + token },
      }),
    }),
  );
});
test.each([undefined, { value: "invalid" }])(
  "rejects missing or malformed cookies (case %#)",
  async (cookie) => {
    get.mockReturnValue(cookie);
    await expect(changePasswordAction(input)).resolves.toEqual({
      success: false,
      message: "Please sign in to continue.",
    });
    expect(mutate).not.toHaveBeenCalled();
  },
);
test("validates input even if client validation was skipped", async () => {
  await expect(
    changePasswordAction({ ...input, newPassword: input.currentPassword }),
  ).resolves.toMatchObject({ success: false });
  expect(mutate).not.toHaveBeenCalled();
});
test.each([
  ["PASSWORD_CHANGE_FAILED", "Check your current password or sign in again."],
  ["UNAUTHENTICATED", "Please sign in to continue."],
  ["BAD_USER_INPUT", "Please check your password details."],
])("maps %s to a safe message", async (code, message) => {
  mutate.mockRejectedValue(
    new CombinedGraphQLErrors({
      errors: [{ message: "private detail", extensions: { code } }],
    }),
  );
  await expect(changePasswordAction(input)).resolves.toEqual({ success: false, message });
});
test("does not retry an uncertain password change", async () => {
  mutate.mockRejectedValue(new Error("offline"));
  await expect(changePasswordAction(input)).resolves.toEqual({
    success: false,
    message: expect.stringContaining("couldn't confirm"),
  });
  expect(mutate).toHaveBeenCalledTimes(1);
});
