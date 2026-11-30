import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";

const sourceRoot = new URL("../dist/", import.meta.url);
const outputRoot = new URL("server/", sourceRoot);
const types = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  png: "image/png",
  jpg: "image/jpeg",
  pdf: "application/pdf",
};

async function collect(directory, prefix = "") {
  const files = {};
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = prefix + "/" + entry.name;
    if (entry.isDirectory()) {
      if (entry.name !== "server" && !entry.name.startsWith(".")) {
        Object.assign(files, await collect(new URL(entry.name + "/", directory), path));
      }
      continue;
    }
    const type = types[entry.name.split(".").at(-1)];
    if (!type) throw new Error("Missing content type for " + path);
    const isBinary = !type.startsWith("text/");
    const contents = await readFile(new URL(entry.name, directory), isBinary ? "base64" : "utf8");
    files[path] = [type, contents, isBinary];
  }
  return files;
}

const assets = await collect(sourceRoot);
const source = await readFile(new URL("../worker/index.js", import.meta.url), "utf8");
await mkdir(outputRoot, { recursive: true });
await writeFile(new URL("index.js", outputRoot), "const assets = " + JSON.stringify(assets) + ";\n" + source);
