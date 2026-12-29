import { query } from "@/lib/graphql/apollo-server";
import { PublicProfileDocument } from "@/lib/graphql/generated";
import { getPublicProfile } from "./get-public-profile";

jest.mock("@/lib/graphql/apollo-server", () => ({ query: jest.fn() }));

const runQuery = query as jest.Mock;

it("requests the public fields for the given username", async () => {
  const profile = { id: "1", username: "maria", displayName: "Maria Silva" };
  runQuery.mockResolvedValueOnce({ data: { publicProfile: profile } });
  await expect(getPublicProfile("maria")).resolves.toEqual(profile);
  expect(runQuery).toHaveBeenCalledWith({
    query: PublicProfileDocument,
    variables: { username: "maria" },
    errorPolicy: "none",
  });
});

it("returns null for a missing profile", async () => {
  runQuery.mockResolvedValueOnce({ data: { publicProfile: null } });
  await expect(getPublicProfile("missing")).resolves.toBeNull();
});

it("propagates API failures so the page can offer a retry", async () => {
  runQuery.mockRejectedValueOnce(new Error("API unavailable"));
  await expect(getPublicProfile("maria")).rejects.toThrow("API unavailable");
});
