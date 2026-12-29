/** @jest-environment node */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getClient } from "@/lib/graphql/apollo-server";
import { logoutAction } from "./logout.action";

jest.mock("next/headers", () => ({ cookies: jest.fn() }));
jest.mock("next/navigation", () => ({ redirect: jest.fn() }));
jest.mock("@/lib/graphql/apollo-server", () => ({ getClient: jest.fn() }));

const mutate = jest.fn();
const remove = jest.fn();
const get = jest.fn();
const token = "x".repeat(43);

beforeEach(() => {
  jest.resetAllMocks();
  get.mockReturnValue({ value: token });
  (cookies as jest.Mock).mockResolvedValue({ get, delete: remove });
  (getClient as jest.Mock).mockReturnValue({ mutate });
  jest.mocked(redirect).mockImplementation(() => {
    throw new Error("redirect");
  });
});

test("revokes the current session before clearing the cookie and redirecting", async () => {
  mutate.mockResolvedValue({ data: { logout: true } });
  await expect(logoutAction()).rejects.toThrow("redirect");
  expect(mutate.mock.calls[0][0].context.headers).toEqual({
    cookie: "instamoments_session=" + token,
  });
  expect(remove).toHaveBeenCalledWith("instamoments_session");
  expect(redirect).toHaveBeenCalledWith("/login");
});

test("keeps the cookie for retry when revocation cannot be confirmed", async () => {
  mutate
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce({ data: { logout: false } });
  for (let i = 0; i < 2; i++)
    await expect(logoutAction()).resolves.toContain("try again");
  expect(remove).not.toHaveBeenCalled();
  expect(redirect).not.toHaveBeenCalled();
});

test("allows sign-out after the browser cookie expires", async () => {
  get.mockReturnValue(undefined);
  await expect(logoutAction()).rejects.toThrow("redirect");
  expect(mutate).not.toHaveBeenCalled();
  expect(redirect).toHaveBeenCalledWith("/login");
});
