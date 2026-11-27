/* Static, source-linked examples of Astra's saved protein/interaction recall. */
(() => {
  "use strict";
  const script = document.currentScript;
  const sourceURL = new URL("recall_visual_examples/manifest.json", script?.src || location.href);
  const hosts = [...document.querySelectorAll(".recall-carousel")];
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const url = (path) => new URL(path, sourceURL).href;
  const instances = [];
  class RecallCarousel {
    constructor(host) {
      this.host = host;
      this.items = [];
      this.index = 0;
      this.generation = 0;
      this.preloads = [];
      host.tabIndex = 0;
      host.setAttribute("role", "group");
      host.setAttribute("aria-roledescription", "image carousel");
      host.setAttribute("aria-label", "Astra protein and residue recall examples");
      const controls = make("div", "recall-controls");
      this.previous = make("button", "", "← Previous");
      this.previous.type = "button";
      this.next = make("button", "", "Next →");
      this.next.type = "button";
      this.select = make("select");
      this.select.setAttribute("aria-label", "Select recall example");
      this.counter = make("span", "recall-counter");
      this.counter.setAttribute("aria-live", "polite");
      controls.append(this.previous, this.select, this.counter, this.next);
      this.status = make("p", "recall-status", "Preparing verified recall examples…");
      this.link = make("a", "recall-zoom");
      this.link.target = "_blank";
      this.link.rel = "noopener";
      this.image = make("img", "recall-image");
      this.image.decoding = "async";
      this.link.append(this.image);
      this.annotations = make("p", "recall-annotations");
      this.quotes = make("div", "recall-quotes");
      host.replaceChildren(controls, this.status, this.link, this.annotations, this.quotes);
      this.previous.onclick = () => this.show(this.index - 1);
      this.next.onclick = () => this.show(this.index + 1);
      this.select.onchange = () => this.show(Number(this.select.value));
      host.addEventListener("keydown", (e) => {
        if (e.target.closest("select,input,textarea") || e.ctrlKey || e.altKey || e.metaKey) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          this.show(this.index + (e.key === "ArrowLeft" ? -1 : 1));
        }
      });
    }
    update(manifest) {
      this.manifest = manifest;
      this.items = (manifest.cases || []).filter((r) => r.status === "ready" && r.image);
      this.select.replaceChildren(
        ...this.items.map((r, i) => {
          const o = make("option", "", r.title || r.case_id);
          o.value = String(i);
          return o;
        })
      );
      if (!this.items.length) {
        this.link.hidden = true;
        this.previous.disabled = this.next.disabled = this.select.disabled = true;
        return;
      }
      this.show(0);
    }
    show(index) {
      const item = this.items[index];
      if (!item) return;
      this.index = index;
      this.select.value = String(index);
      this.previous.disabled = index === 0;
      this.next.disabled = index === this.items.length - 1;
      this.counter.textContent = `${index + 1} / ${this.items.length}`;
      this.status.textContent = `Loading ${item.title || item.case_id}…`;
      this.status.hidden = false;
      this.link.hidden = true;
      this.image.alt = item.alt || `${item.case_id}: current Astra ligand pose and residues named in its saved explanation.`;
      this.link.href = url(item.image);
      this.link.setAttribute("aria-label", `Open ${item.case_id} full-resolution structure image`);
      this.annotations.textContent = item.annotation_note || "";
      this.annotations.hidden = !item.annotation_note;
      this.quotes.replaceChildren(
        ...(item.quotes || []).map((quote) => {
          const section = make("section", "recall-quote");
          const title = make("div", "recall-quote-title", "Astra");
          section.append(title, make("blockquote", "", quote.text));
          return section;
        })
      );
      const generation = ++this.generation;
      this.image.onload = () => {
        if (generation !== this.generation) return;
        this.link.hidden = false;
        this.status.hidden = true;
        this.preloads = [index - 1, index + 1]
          .filter((i) => this.items[i])
          .map((i) => {
            const image = new Image();
            image.src = url(this.items[i].image);
            return image;
          });
      };
      this.image.onerror = () => {
        if (generation !== this.generation) return;
        this.status.textContent = "The structure image is unavailable. Try another example or refresh.";
        this.status.hidden = false;
      };
      this.image.src = this.link.href;
    }
  }
  for (const host of hosts) instances.push(new RecallCarousel(host));
  function render(manifest) {
    for (const instance of instances) instance.update(manifest);
  }
  if (window.RECALL_VISUAL_MANIFEST) render(window.RECALL_VISUAL_MANIFEST);
  if (location.protocol !== "file:" || !window.RECALL_VISUAL_MANIFEST) {
    fetch(sourceURL, { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("Unavailable");
        return r.json();
      })
      .then(render)
      .catch(() => {});
  }
  Object.defineProperty(window, "recallCarousels", { value: { instances }, writable: false });
})();
