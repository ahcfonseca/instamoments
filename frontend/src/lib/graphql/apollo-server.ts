import "server-only";
import { HttpLink } from "@apollo/client";
import {
  ApolloClient,
  InMemoryCache,
  registerApolloClient,
} from "@apollo/client-integration-nextjs";

export function createServerClient(request: typeof fetch = fetch) {
  const uri = process.env.GRAPHQL_URL;
  if (!uri) throw new Error("GRAPHQL_URL is required to query the API.");

  return new ApolloClient({
    cache: new InMemoryCache(),
    link: new HttpLink({
      uri,
      fetch: request,
      fetchOptions: { cache: "no-store", redirect: "error" },
    }),
  });
}

export const { getClient, query } = registerApolloClient(() => createServerClient());
