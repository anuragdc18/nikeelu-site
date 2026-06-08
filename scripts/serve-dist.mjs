import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = path.join(root, "dist");
const logFile = path.join(root, "local-server-error.log");
const port = Number(process.argv[2] || 5188);
const host = process.argv[3] || "127.0.0.1";

const logError = async (error) => {
  const message = error instanceof Error ? `${error.stack || error.message}\n` : `${String(error)}\n`;
  await fs.appendFile(logFile, message).catch(() => {});
};

process.on("uncaughtException", (error) => {
  logError(error).finally(() => process.exit(1));
});

process.on("unhandledRejection", (error) => {
  logError(error).finally(() => process.exit(1));
});

const types = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".svg", "image/svg+xml"],
]);

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${host}:${port}`);
    const requested = url.pathname === "/" ? "/nikeelsite.html" : decodeURIComponent(url.pathname);
    const filePath = path.normalize(path.join(dist, requested));

    if (!filePath.startsWith(dist)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    const data = await fs.readFile(filePath);
    res.writeHead(200, {
      "Content-Type": types.get(path.extname(filePath).toLowerCase()) || "application/octet-stream",
    });
    res.end(data);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
});

server.on("error", (error) => {
  logError(error).finally(() => process.exit(1));
});

server.listen(port, host, () => {
  void fs.writeFile(path.join(root, "local-server-ready.txt"), `http://${host}:${port}/`);
});
