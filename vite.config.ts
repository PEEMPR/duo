import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { imagesOptimizer } from "@vinext/cloudflare/images/images-optimizer";

// เวอร์ชันที่ deploy (ตั้งโดย scripts/deploy.ps1) — รันเองในเครื่องจะเป็น "dev"
const env = (k: string, d: string) => JSON.stringify(process.env[k] || d);

export default defineConfig({
  define: {
    __DUO_VERSION__: env("DUO_VERSION", "dev"),
    __DUO_COMMIT__: env("DUO_COMMIT", ""),
    __DUO_BUILT_AT__: env("DUO_BUILT_AT", ""),
  },
  plugins: [
    vinext({
      images: { optimizer: imagesOptimizer() },
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
