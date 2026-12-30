/** @jest-environment node */
import { cookies } from "next/headers";
import { getClient } from "@/lib/graphql/apollo-server";
import { loadSessions, revokeSessions } from "./sessions.actions";
import {
  RevokeSessionDocument,
  RevokeOtherSessionsDocument,
} from "@/lib/graphql/generated";
jest.mock("next/headers", () => ({ cookies: jest.fn() }));
jest.mock("@/lib/graphql/apollo-server", () => ({ getClient: jest.fn() }));
const query = jest.fn(),
  mutate = jest.fn(),
  get = jest.fn();
const token = "a".repeat(43);
beforeEach(() => {
  jest.resetAllMocks();
  (cookies as jest.Mock).mockResolvedValue({ get });
  (getClient as jest.Mock).mockReturnValue({ query, mutate });
  get.mockReturnValue({ value: token });
});
test("requires a cookie for listing and revoking", async () => {
  get.mockReturnValue(undefined);
  expect(await loadSessions()).toEqual({ status: "guest" });
  expect(await revokeSessions({ kind: "others" })).toBe("guest");
  expect(getClient).not.toHaveBeenCalled();
});
test("forwards only the current cookie and requests a bounded uncached page", async () => {
  const page = { nodes: [], hasNextPage: false, endCursor: null };
  query.mockResolvedValue({ data: { activeSessions: page } });
  expect(await loadSessions("cursor")).toEqual({ status: "ready", page });
  expect(query.mock.calls[0][0].context.headers).toEqual({
    cookie: "instamoments_session=" + token,
  });
  expect(query.mock.calls[0][0]).toMatchObject({
    variables: { first: 5, after: "cursor" },
    fetchPolicy: "no-cache",
  });
});
test("distinguishes an unavailable session from bulk sign-out", async () => {
  mutate
    .mockResolvedValueOnce({ data: { revokeSession: false } })
    .mockResolvedValueOnce({ data: { revokeOtherSessions: true } });
  expect(await revokeSessions({ kind: "one", id: "a" })).toBe("missing");
  expect(await revokeSessions({ kind: "others" })).toBe("done");
  expect(mutate.mock.calls[0][0].mutation).toBe(RevokeSessionDocument);
  expect(mutate.mock.calls[1][0].mutation).toBe(RevokeOtherSessionsDocument);
});
