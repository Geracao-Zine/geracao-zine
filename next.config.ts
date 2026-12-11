import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            // O login usa popup do Google Identity Services. Sem liberar o opener
            // para popups, alguns navegadores isolam a janela e o callback nao volta.
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      // Os documentos legais ficam na raiz para serem lidos no GitHub e entram
      // no bundle como texto, sem duplicar o conteudo em um segundo arquivo.
      "*.md": { condition: { query: "?raw" }, type: "text" },
    },
  },
};

export default nextConfig;
