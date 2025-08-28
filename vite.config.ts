import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  base: "/figpack-assistant/", // Base URL for GitHub Pages deployment
  plugins: [react()],
});
