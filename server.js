const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const publicRoot = path.join(root, "public");
const port = Number(process.env.PORT || 5197);

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".avif": "image/avif",
  ".svg": "image/svg+xml; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

function resolveRequestPath(urlPath) {
  let rel = decodeURIComponent(urlPath);
  while (rel.startsWith("/")) rel = rel.slice(1);
  if (!rel) rel = "index.html";

  const base = rel.startsWith("fonts/") || rel.startsWith("flags/") ? publicRoot : root;
  const file = path.resolve(base, rel);

  if (!file.startsWith(base)) return null;
  return file;
}

http
  .createServer((req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    const file = resolveRequestPath(url.pathname);

    if (!file) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    fs.readFile(file, (error, data) => {
      if (error) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }

      res.writeHead(200, {
        "Content-Type": mime[path.extname(file)] || "application/octet-stream",
        "Cache-Control": "no-store",
      });
      res.end(data);
    });
  })
  .listen(port, "127.0.0.1", () => {
    console.log(`http://127.0.0.1:${port}/index.html`);
  });
