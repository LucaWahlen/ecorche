import { defineConfig } from "vite";
import packageJson from "../package.json" with { type: "json" };

export default defineConfig({
  base: "./",
  server: { fs: { allow: [".."] } },
  define: {
    "import.meta.env.VERSION": JSON.stringify(packageJson.version),
    "import.meta.env.YEAR": JSON.stringify(String(new Date().getFullYear())),
  },
});
