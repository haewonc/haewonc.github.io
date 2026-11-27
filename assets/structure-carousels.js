/* Local ChimeraX image carousels. No molecular viewer or external service. */
(() => {
  "use strict";
  const script = document.currentScript;
  const manifestURL = new URL(script?.dataset.manifest || "structure_carousels/manifest.json", script?.src || location.href);
  const hosts = [...document.querySelectorAll(".structure-carousel[data-benchmark]")];
  const instances = [];
  let manifest = window.STRUCTURE_CAROUSELS_MANIFEST || null;
  let pollTimer = null;
  const imageURL = (value) => new URL(value, manifestURL).href;
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  class Carousel {
    constructor(host) {
      this.host = host;
      this.key = host.dataset.benchmark;
      this.items = [];
      this.index = 0;
      this.generation = 0;
      this.preloads = new Map();
      host.tabIndex = 0;
      host.setAttribute("role", "group");
      host.setAttribute("aria-roledescription", "image carousel");
      const controls = make("div", "structure-carousel-controls");
      this.previous = make("button", "", "← Previous");
      this.previous.type = "button";
      this.previous.title = "Previous image (left arrow)";
      this.select = make("select", "structure-carousel-select");
      this.select.setAttribute("aria-label", "Select structure case");
      this.counter = make("span", "structure-carousel-counter");
      this.counter.setAttribute("aria-live", "polite");
      this.next = make("button", "", "Next →");
      this.next.type = "button";
      this.next.title = "Next image (right arrow)";
      controls.append(this.previous, this.select, this.counter, this.next);
      this.status = make("p", "structure-carousel-status");
      this.stage = make("div", "structure-carousel-stage");
      this.loading = make("p", "structure-carousel-loading", "Loading structure images…");
      this.link = make("a", "structure-carousel-zoom");
      this.link.target = "_blank";
      this.link.rel = "noopener";
      this.image = make("img", "structure-carousel-image");
      this.image.decoding = "async";
      this.image.loading = "eager";
      this.link.append(this.image);
      this.stage.append(this.loading, this.link);
      this.caption = make("p", "structure-carousel-caption");
      host.replaceChildren(controls, this.status, this.stage, this.caption);
      this.previous.onclick = () => this.step(-1);
      this.next.onclick = () => this.step(1);
      this.select.onchange = () => this.show(Number(this.select.value));
      host.addEventListener("keydown", (event) => {
        if (event.target.closest("select,input,textarea") || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          this.step(event.key === "ArrowLeft" ? -1 : 1);
        }
      });
    }
    update(spec) {
      if (!spec) {
        this.unavailable("Structure images are being prepared.");
        return;
      }
      const selected = this.items[this.index]?.case_id;
      this.spec = spec;
      this.items = (spec.cases || []).filter((item) => item.image && (!item.status || item.status === "ready"));
      const expected = Number(spec.expected) || (spec.cases || []).length;
      const pending = Math.max(0, expected - this.items.length);
      this.host.setAttribute("aria-label", `${spec.label || this.key} structures`);
      this.status.textContent = pending ? `${this.items.length} of ${expected} images ready · ${pending} rendering` : "";
      this.status.hidden = !pending;
      if (!this.items.length) {
        this.unavailable("ChimeraX images are rendering. They will appear here when ready.");
        return;
      }
      this.select.replaceChildren(
        ...this.items.map((item, index) => {
          const option = make("option", "", item.case_id);
          option.value = String(index);
          return option;
        })
      );
      let index = this.items.findIndex((item) => item.case_id === selected);
      if (index < 0) index = this.items.findIndex((item) => item.case_id === spec.default_case_id);
      if (index < 0 && spec.default_case_id) index = this.items.findIndex((item) => item.case_id.includes(spec.default_case_id));
      this.show(Math.max(0, index));
    }
    unavailable(message) {
      this.previous.disabled = this.next.disabled = this.select.disabled = true;
      this.counter.textContent = "0 ready";
      this.loading.textContent = message;
      this.loading.hidden = false;
      this.link.hidden = true;
      this.caption.hidden = true;
    }
    step(delta) {
      const next = this.index + delta;
      if (next >= 0 && next < this.items.length) this.show(next);
    }
    show(index) {
      const item = this.items[index];
      if (!item) return;
      this.index = index;
      this.select.disabled = false;
      this.select.value = String(index);
      this.previous.disabled = index === 0;
      this.next.disabled = index === this.items.length - 1;
      this.counter.textContent = `${index + 1} / ${this.items.length}`;
      const url = imageURL(item.image);
      this.link.href = url;
      this.link.setAttribute("aria-label", `Open ${item.case_id} full-resolution ChimeraX image`);
      this.caption.textContent = item.caption || "";
      this.caption.hidden = !item.caption;
      if (this.image.getAttribute("src") === url && this.image.complete && this.image.naturalWidth) {
        this.preloadNeighbors();
        return;
      }
      const generation = ++this.generation;
      this.loading.textContent = `Loading ${item.case_id}…`;
      this.loading.hidden = false;
      this.link.hidden = true;
      this.image.alt = `${item.case_id}. ${item.alt || "ChimeraX comparison of predicted and native ligand poses."}`;
      this.image.onload = () => {
        if (generation !== this.generation) return;
        this.loading.hidden = true;
        this.link.hidden = false;
        this.preloadNeighbors();
      };
      this.image.onerror = () => {
        if (generation !== this.generation) return;
        this.loading.textContent = `${item.case_id} image is not yet available. Try another case or refresh.`;
        this.loading.hidden = false;
        this.link.hidden = true;
      };
      this.image.src = url;
    }
    preloadNeighbors() {
      const urls = [this.index - 1, this.index + 1].filter((index) => this.items[index]).map((index) => imageURL(this.items[index].image));
      for (const [url] of this.preloads) if (!urls.includes(url)) this.preloads.delete(url);
      for (const url of urls)
        if (!this.preloads.has(url)) {
          const image = new Image();
          image.decoding = "async";
          image.src = url;
          this.preloads.set(url, image);
        }
    }
  }

  function render(value) {
    manifest = value;
    for (const instance of instances) instance.update(value?.benchmarks?.[instance.key]);
  }
  async function refresh() {
    try {
      const response = await fetch(manifestURL, { cache: "no-store" });
      if (!response.ok) throw new Error(`Manifest unavailable (${response.status})`);
      render(await response.json());
    } catch (error) {
      if (!manifest) for (const instance of instances) instance.unavailable("Structure images are being prepared. Refresh this page shortly.");
    }
    const pending = instances.some((instance) => (Number(instance.spec?.expected) || 0) > instance.items.length);
    if (pending && location.protocol !== "file:")
      pollTimer = setTimeout(() => {
        if (document.visibilityState === "visible") refresh();
        else pollTimer = null;
      }, 30000);
  }
  for (const host of hosts) instances.push(new Carousel(host));
  if (manifest) render(manifest);
  if (location.protocol !== "file:" || !manifest) refresh();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && !pollTimer && instances.some((instance) => Number(instance.spec?.expected) > instance.items.length))
      refresh();
  });
  Object.defineProperty(window, "structureCarousels", {
    value: {
      instances,
      get manifest() {
        return manifest;
      },
    },
    writable: false,
  });
})();
