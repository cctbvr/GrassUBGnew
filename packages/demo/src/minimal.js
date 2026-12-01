import LibcurlClient from "@mercuryworkshop/libcurl-transport";
import { Controller } from "@mercuryworkshop/scramjet-controller";

const form = document.querySelector("#navigation");
const input = document.querySelector("#url");
const go = document.querySelector("#go");
const status = document.querySelector("#status");
const viewer = document.querySelector("#viewer");
const base = new URL("./", location.href);
let frame;
let testOrigin;

function timed(promise, label, ms = 15000) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(label + " timed out")), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

function checkedUrl(value) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.origin !== testOrigin ||
      url.username || url.password) {
    throw new Error("Only the configured HTTPS test origin is allowed: " + testOrigin);
  }
  return url;
}

async function init() {
  const test = new URL(import.meta.env.VITE_TEST_ORIGIN || "https://example.com");
  if (test.protocol !== "https:" || test.username || test.password) {
    throw new Error("The test origin must be an HTTPS origin without credentials.");
  }
  testOrigin = test.origin;
  input.value = testOrigin + "/";
  const relayValue = import.meta.env.VITE_WISP_URL;
  if (!relayValue) {
    throw new Error("No authorized relay configured. Set WISP_URL in repository variables and rebuild.");
  }
  const relay = new URL(relayValue);
  if (relay.username || relay.password ||
      (relay.protocol !== "wss:" && !(location.protocol === "http:" && relay.protocol === "ws:" && ["localhost", "127.0.0.1", "[::1]"].includes(relay.hostname)))) {
    throw new Error("Use a secure wss:// relay (ws:// is supported for local development only).");
  }
  if (!("serviceWorker" in navigator)) throw new Error("Service workers require HTTPS or localhost.");

  status.textContent = "Starting service worker…";
  await navigator.serviceWorker.register(new URL("sw.js", base), { scope: base.pathname });
  const registration = await timed(navigator.serviceWorker.ready, "Service worker");
  if (!registration.active) throw new Error("Service worker is not active.");

  status.textContent = "Starting proxy controller…";
  const client = new LibcurlClient({ wisp: relay.href });
  // The demonstration permits requests only to the configured test origin.
  // The separately hosted relay must also enforce its own access controls.
  const transport = new Proxy(client, {
    get(target, key) {
      if (key === "request") return (url, ...args) => target.request(checkedUrl(url), ...args);
      if (key === "connect") return (url, ...args) => {
        const remote = new URL(url);
        if (remote.protocol !== "wss:") throw new Error("Only secure test WebSockets are allowed.");
        const check = new URL(remote.href);
        check.protocol = "https:";
        checkedUrl(check);
        return target.connect(remote, ...args);
      };
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  const controller = new Controller({
    serviceworker: registration.active,
    transport,
    config: {
      prefix: new URL("~/sj/", base).pathname,
      scramjetPath: new URL("scramjet/scramjet.js", base).pathname,
      injectPath: new URL("controller/controller.inject.js", base).pathname,
      wasmPath: new URL("scramjet/scramjet.wasm", base).pathname,
    },
  });
  await timed(controller.wait(), "Proxy controller");
  frame = controller.createFrame(viewer);
  input.disabled = false;
  go.disabled = false;
  status.textContent = "Engine initialized. Enter a URL on " + testOrigin + " and click Go to test the relay.";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!frame) return;
  try {
    const url = checkedUrl(input.value.trim());
    frame.go(url.href);
    status.textContent = "Navigation requested: " + url.href;
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : String(error);
  }
});
init().catch((error) => {
  status.textContent = "Startup error: " + (error instanceof Error ? error.message : String(error));
  console.error(error);
});
