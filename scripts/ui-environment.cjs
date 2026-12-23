// Component interactions use a DOM emulator and the built Next route handler.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const base = path.resolve(__dirname, "..");
const tempRoot = process.env.TGH_TEST_TMP || os.tmpdir();
fs.mkdirSync(tempRoot, { recursive: true });
const directory = fs.mkdtempSync(path.join(tempRoot, "tgh-ui-"));
process.env.TGH_DATA_DIR = directory;
process.env.TGH_PAYMENT_MODE = "demo";
process.env.TGH_DEMO_ACCOUNT = "true";
process.env.TGH_CATALOG_PATH = "";
process.env.TGH_SHIPPING_RUPEES = "0";
process.env.TGH_TAX_BASIS_POINTS = "0";
globalThis.AsyncLocalStorage = require("node:async_hooks").AsyncLocalStorage;
const NativeForm = global.FormData;
const NativeFile = global.File;
const { NextRequest } = require("next/server");
const { routeModule } = require("../.next/server/app/api/[...path]/route.js");
// Node runs these component tests outside the Next CSS module loader.
require.extensions[".css"] = (mod) => {
  mod.exports = {};
};
const { JSDOM } = require("jsdom");
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost:3000",
  pretendToBeVisual: true,
});
const win = dom.window;
globalThis.self = win;
for (const k of [
  "window",
  "document",
  "navigator",
  "localStorage",
  "history",
  "location",
  "HTMLElement",
  "HTMLInputElement",
  "HTMLFormElement",
  "HTMLDialogElement",
  "Event",
  "MouseEvent",
  "File",
  "FormData",
  "FileReader",
  "MutationObserver",
  "getComputedStyle",
]) {
  Object.defineProperty(globalThis, k, {
    value:
      k === "window"
        ? win
        : k === "getComputedStyle"
          ? win.getComputedStyle.bind(win)
          : win[k],
    configurable: true,
  });
}
globalThis.requestAnimationFrame = win.requestAnimationFrame.bind(win);
globalThis.cancelAnimationFrame = win.cancelAnimationFrame.bind(win);
win.matchMedia = () => ({
  matches: false,
  addEventListener() {},
  removeEventListener() {},
});
win.HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute("open", "");
};
win.HTMLDialogElement.prototype.close = function () {
  this.removeAttribute("open");
};
global.URL.createObjectURL = () =>
  "blob:http://localhost:3000/" + require("node:crypto").randomUUID();
global.URL.revokeObjectURL = () => {};
let cookie = "";
globalThis.fetch = async (url, init = {}) => {
  const full = new URL(String(url), "http://localhost:3000"),
    parts = full.pathname.slice(5).split("/");
  if (!full.pathname.startsWith("/api/"))
    throw Error("Unexpected component request " + full.pathname);
  const headers = new Headers(init.headers);
  headers.set("host", "localhost:3000");
  if (cookie) headers.set("cookie", cookie);
  let body = init.body;
  if (body instanceof win.FormData) {
    const converted = new NativeForm();
    for (const [k, v] of body.entries()) {
      if (typeof v === "string") converted.append(k, v);
      else {
        const bytes = await new Promise((resolve, reject) => {
          const reader = new win.FileReader();
          reader.onload = () => resolve(new Uint8Array(reader.result));
          reader.onerror = reject;
          reader.readAsArrayBuffer(v);
        });
        converted.append(k, new NativeFile([bytes], v.name, { type: v.type }));
      }
    }
    body = converted;
  }
  const method = init.method || "GET";
  const req = new NextRequest(full, { method, headers, body });
  // The component DOM and the server use different FormData realms.
  // Multipart wire decoding is exercised separately by the HTTP journey tests.
  if (body instanceof NativeForm)
    Object.defineProperty(req, "formData", { value: async () => body });
  if (body && !req.headers.has("content-length"))
    req.headers.set(
      "content-length",
      String((await req.clone().arrayBuffer()).byteLength),
    );
  await routeModule.ensureUserland();
  const res = await routeModule.userland[method](req, {
    params: Promise.resolve({ path: parts }),
  });
  const set = res.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  return res;
};
module.exports = {
  savedBytes: fs.readFileSync(
    path.join(base, "public/images/products/mini-1.webp"),
  ),
  close: () => {
    dom.window.close();
    globalThis.tghSql?.close();
    fs.rmSync(directory, { recursive: true, force: true });
  },
};
