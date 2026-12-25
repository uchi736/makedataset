// 画面の試験で使う道具。教材を配る小さなサーバーと、Playwright のブラウザーを用意する。
import http from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8" };

/** {browser, url, stop} を返す。Playwright がなければ、試験を飛ばして終わる */
export async function launch() {
  let chromium;
  try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch { console.log("Playwright がないので、画面の確認を飛ばします。"); process.exit(0); }
  const server = http.createServer((q, r) => {
    const f = join(root, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).replace(/\/$/, "/index.html"));
    if (!f.startsWith(root) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404).end(); return; }
    r.writeHead(200, { "content-type": TYPE[extname(f)] || "application/octet-stream" });
    createReadStream(f).pipe(r);
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const browser = await chromium.launch();
  return { browser, url: `http://127.0.0.1:${server.address().port}/`, stop: async () => { await browser.close(); server.close(); } };
}
