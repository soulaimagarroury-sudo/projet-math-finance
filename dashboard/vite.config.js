import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Les résultats du notebook 05 (results/dashboard_data.json) sont servis tels quels.
export default defineConfig({
  plugins: [react()],
  base: "./",
  publicDir: "../results",
  server: { port: 5173 },
});
