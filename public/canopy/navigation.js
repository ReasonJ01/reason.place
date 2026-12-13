// Keep the canopy and its animation clock alive across the static pages.
const supportsOffline = "serviceWorker" in navigator && !["localhost", "127.0.0.1"].includes(location.hostname);
const isRecipe = url => url.pathname.startsWith("/recipes/");

function registerWorker() {
  return navigator.serviceWorker.register("/recipes/sw.js");
}

if (supportsOffline && isRecipe(location)) registerWorker().catch(() => {});

// A visit starting at / is outside the recipe worker's scope, even after
// same-document navigation. Save these visits in the worker's existing cache.
async function saveVisit(url, response) {
  // navigator.serviceWorker.ready never resolves for a document created at /.
  const registration = await registerWorker();
  const worker = registration.installing || registration.waiting || registration.active;
  if (!worker) return;
  if (worker.state !== "activated") {
    await new Promise(resolve => {
      function settled() {
        if (worker.state !== "activated" && worker.state !== "redundant") return;
        worker.removeEventListener("statechange", settled);
        resolve();
      }
      worker.addEventListener("statechange", settled);
      settled();
    });
  }
  const name = (await caches.keys()).find(key => key.startsWith("recipe-catalogue-"));
  if (name) await (await caches.open(name)).put(url, response);
}

async function loadPage(url, signal) {
  const outsideScope = supportsOffline && isRecipe(url) && !navigator.serviceWorker.controller;
  let response;
  try {
    response = await fetch(url, { signal, headers: { Accept: "text/html" } });
  } catch (error) {
    if (!outsideScope || signal.aborted) throw error;
    response = await caches.match(url);
  }
  if (!response?.ok || response.redirected || !response.headers.get("Content-Type")?.includes("text/html")) {
    throw new Error("Use normal navigation");
  }
  const copy = outsideScope && response.clone();
  const page = new DOMParser().parseFromString(await response.text(), "text/html");
  if (!page.querySelector("#light") || !page.querySelector("#main")) throw new Error("Different layout");
  if (copy) saveVisit(url, copy).catch(() => {});
  return page;
}

function render(page) {
  document.title = page.title;
  for (const selector of ['link[rel="canonical"]', 'link[rel="manifest"]', 'meta[name="description"]']) {
    document.head.querySelector(selector)?.remove();
    const element = page.head.querySelector(selector);
    if (element) document.head.append(element);
  }
  // Move the original pause button with its state and event listener intact.
  page.querySelector("#motion").replaceWith(document.querySelector("#motion"));
  document.querySelector(".notebook").replaceWith(page.querySelector(".notebook"));
  document.querySelector("#main").focus({ preventScroll: true });
}

window.navigation?.addEventListener("navigate", event => {
  const url = new URL(event.destination.url);
  if (!event.canIntercept || event.hashChange || event.downloadRequest != null ||
      event.formData || event.navigationType === "reload" || url.origin !== location.origin ||
      !/^\/(recipes\/(?:[a-z0-9-]+\/)?)?$/.test(url.pathname)) return;

  event.intercept({
    focusReset: "manual",
    async handler() {
      try {
        const page = await loadPage(url, event.signal);
        if (!event.signal.aborted) render(page);
      } catch {
        // The intercepted URL is already current. Let the browser handle errors,
        // redirects and pages that no longer share this layout.
        if (!event.signal.aborted) location.reload();
      }
    },
  });
});
