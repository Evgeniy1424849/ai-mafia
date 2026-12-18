import { defineConfig, loadEnv } from "vite";
import { api, model } from "./server/api.ts";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ["OPENAI_", "MAFIA_MODERATOR_ID"]);
  const handler = api(
    env.OPENAI_API_KEY
      ? model(env.OPENAI_API_KEY, env.OPENAI_MODEL)
      : undefined,
    env.MAFIA_MODERATOR_ID,
  );
  return {
    server: {
      fs: {
        deny: [
          ".env",
          ".env.*",
          "*.{crt,pem}",
          "**/.git/**",
          "**/.mafia-data/**",
        ],
      },
    },
    plugins: [
      {
        name: "mafia",
        generateBundle(_, bundle) {
          const assets = [
            "/",
            "/city.png",
            "/sky.png",
            "/harbor.webp",
            "/quay.webp",
            "/club.png",
            "/extra.png",
            "/manifest.webmanifest",
            "/icon-192.png",
            "/icon-512.png",
            "/hat.svg",
            ...Object.keys(bundle)
              .filter((x) => x.startsWith("assets/"))
              .map((x) => "/" + x),
          ];
          const key = "mafia-" + Date.now();
          this.emitFile({
            type: "asset",
            fileName: "sw.js",
            source:
              "const key=" +
              JSON.stringify(key) +
              ", urls=" +
              JSON.stringify(assets) +
              ";" +
              `
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(urls))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mafia-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
const url=new URL(e.request.url)
if(url.origin!==self.location.origin||e.request.method!=='GET')return
if(url.pathname==='/api/status'){e.respondWith(fetch(e.request).catch(()=>Response.json({ai:false})));return}
if(urls.includes(url.pathname))e.respondWith(caches.open(key).then(c=>c.match(url.pathname)).then(hit=>hit||fetch(e.request)))
})`,
          });
        },
        configureServer(s) {
          s.middlewares.use("/api", handler);
        },
        configurePreviewServer(s) {
          s.middlewares.use("/api", handler);
        },
      },
    ],
  };
});
