/** @jest-environment node */
import { cookies } from "next/headers";
import { getClient } from "@/lib/graphql/apollo-server";
import { getSession } from "./get-session";

jest.mock("server-only", () => ({}), { virtual: true });
jest.mock("next/headers", () => ({ cookies: jest.fn() }));
jest.mock("@/lib/graphql/apollo-server", () => ({ getClient: jest.fn() }));

const query = jest.fn();
const token = "a".repeat(43);
const get = jest.fn();
beforeEach(() => {
  jest.resetAllMocks();
  (cookies as jest.Mock).mockResolvedValue({ get });
  (getClient as jest.Mock).mockReturnValue({ query });
  get.mockReturnValue({ value: token });
});

test("skips the API without a usable session cookie", async () => {
  get.mockReturnValueOnce(undefined).mockReturnValueOnce({ value: "bad" });
  await expect(getSession()).resolves.toEqual({ status: "guest" });
  await expect(getSession()).resolves.toEqual({ status: "guest" });
  expect(query).not.toHaveBeenCalled();
});

test("sends only the session cookie and never reuses a previous identity", async () => {
  const user = {
    id: "1",
    displayName: "Luna",
    username: "luna",
    email: "luna@example.com",
  };
  query
    .mockResolvedValueOnce({ data: { me: user } })
    .mockResolvedValueOnce({ data: { me: null } });
  await expect(getSession()).resolves.toEqual({ status: "authenticated", user });
  expect(query.mock.calls[0][0].context.headers).toEqual({
    cookie: "instamoments_session=" + token,
  });
  expect(query.mock.calls[0][0].fetchPolicy).toBe("no-cache");
  await expect(getSession()).resolves.toEqual({ status: "guest" });
});

test("distinguishes an unavailable API from a missing session", async () => {
  query.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({});
  await expect(getSession()).resolves.toEqual({ status: "unavailable" });
  await expect(getSession()).resolves.toEqual({ status: "unavailable" });
});
