import type { CodegenConfig } from "@graphql-codegen/cli";

const config: CodegenConfig = {
  schema: "../backend/schema.graphql",
  documents: "src/features/**/*.graphql",
  generates: {
    "src/lib/graphql/generated.ts": {
      plugins: ["typescript-operations", "typed-document-node"],
      config: {
        useTypeImports: true,
        scalars: { DateTime: "string" },
      },
    },
  },
};

export default config;
