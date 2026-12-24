import tailwind from "@tailwindcss/vite";
export default {
  plugins: [tailwind()],
  server: { fs:{deny:[".env",".env.*","**/*.db*","**/.git/**","*.{crt,pem}"]}, proxy: { "/api": "http://localhost:3000" } },
};
