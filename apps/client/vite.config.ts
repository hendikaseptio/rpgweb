import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  // Folder assets di root repo disajikan sebagai public dir (berisi tiles hasil asset pipeline).
  publicDir: fileURLToPath(new URL("../../assets", import.meta.url)),
});
