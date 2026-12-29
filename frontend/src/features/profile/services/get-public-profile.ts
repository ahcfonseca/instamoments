import { query } from "@/lib/graphql/apollo-server";
import { PublicProfileDocument } from "@/lib/graphql/generated";

export async function getPublicProfile(username: string) {
  const { data } = await query({
    query: PublicProfileDocument,
    variables: { username },
    errorPolicy: "none",
  });

  if (!data) throw new Error("Missing profile query response.");
  return data.publicProfile;
}
