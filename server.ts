import { createServer } from "node:http";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
if (!existsSync(".env"))
  writeFileSync(
    ".env",
    "TEACHER_PASSWORD=" +
      randomBytes(9).toString("hex") +
      "\nSESSION_SECRET=" +
      randomBytes(32).toString("hex"),
    { mode: 0o600 },
  );
process.loadEnvFile();
const { default: handler } = await import("./api/game.ts");
createServer(async (req: any, res) => {
  try {
    if (req.url === "/api/game") {
      let raw = "";
      for await (let chunk of req) {
        raw += chunk;
        if (raw.length > 8192) throw Error();
      }
      req.body = JSON.parse(raw);
      return await handler(req, res);
    }
    let path = req.url.split("?")[0];
    if (!/^\/assets\/[\w.-]+$/.test(path)) path = "/index.html";
    res.setHeader(
      "Content-Type",
      path.endsWith(".js")
        ? "application/javascript"
        : path.endsWith(".css")
          ? "text/css"
          : "text/html; charset=utf-8",
    );
    res.end(readFileSync("dist" + path));
  } catch {
    res.writeHead(400);
    res.end();
  }
}).listen(3000, () =>
  console.log("http://localhost:3000 · 교사 비밀번호는 .env에서 확인"),
);
