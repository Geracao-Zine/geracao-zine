import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  turbopack: {
    rules: {
      // Os documentos legais ficam na raiz para serem lidos no GitHub e entram
      // no bundle como texto, sem duplicar o conteudo em um segundo arquivo.
      "*.md": { condition: { query: "?raw" }, type: "text" },
    },
  },
};

export default nextConfig;
