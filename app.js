"use strict";

const http = require("node:http");
const path = require("node:path");
const { createRequire } = require("node:module");

const webDirectory = path.join(__dirname, "apps", "web");
const requireWeb = createRequire(path.join(webDirectory, "package.json"));
const next = requireWeb("next");
const app = next({ dev: false, dir: webDirectory });
const handle = app.getRequestHandler();
const port = Number(process.env.PORT || 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT: ${process.env.PORT}`);
}

app.prepare()
  .then(() => {
    const server = http.createServer((request, response) => {
      handle(request, response);
    });

    server.on("error", (error) => {
      console.error("Failed to start the web server:", error);
      process.exitCode = 1;
    });

    server.listen(port, () => {
      console.log(`Web server listening on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("Failed to prepare the web app:", error);
    process.exitCode = 1;
  });
