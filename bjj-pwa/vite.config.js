import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: [
        "favicon.ico",
        "icons/apple-touch-icon.png",
      ],
      manifest: {
        name: "Controle da Academia BJJ",
        short_name: "Academia BJJ",
        description: "Alunos, mensalidades, presença e cobranças da academia de Jiu-Jitsu.",
        theme_color: "#16181A",
        background_color: "#16181A",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        scope: "/",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // Cache de todos os assets estáticos gerados no build para uso offline
        globPatterns: ["**/*.{js,css,html,png,svg,ico,woff2}"],
        // Deixa o app funcionar offline após a primeira visita (navegação SPA)
        navigateFallback: "/index.html",
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
});
