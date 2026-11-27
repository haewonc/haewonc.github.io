/* Static, source-verified ChimeraX comparisons for the separate ten-case study. */
(() => {
  "use strict";
  const script = document.currentScript,
    defaultURL = new URL("manifest.json", script?.src || location.href);
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const instances = [];
  class ITSCarousel {
    constructor(host) {
      this.host = host;
      this.sourceURL = host.dataset.manifest ? new URL(host.dataset.manifest, location.href) : defaultURL;
      this.items = [];
      this.index = 0;
      this.generation = 0;
      this.preloads = [];
      host.tabIndex = 0;
      host.setAttribute("role", "group");
      host.setAttribute("aria-roledescription", "image carousel");
      host.setAttribute("aria-label", "Astra and AF3 hundred-pose structure comparisons");
      const controls = make("div", "its-controls");
      this.previous = make("button", "", "← Previous");
      this.previous.type = "button";
      this.next = make("button", "", "Next →");
      this.next.type = "button";
      this.select = make("select");
      this.select.setAttribute("aria-label", "Select hundred-pose structure case");
      this.counter = make("span", "its-counter");
      this.counter.setAttribute("aria-live", "polite");
      controls.append(this.previous, this.select, this.counter, this.next);
      this.progress = make("p", "its-progress");
      this.status = make("p", "its-status", "Preparing verified structure comparisons…");
      this.link = make("a", "its-zoom");
      this.link.target = "_blank";
      this.link.rel = "noopener";
      this.image = make("img", "its-image");
      this.image.decoding = "async";
      this.link.append(this.image);
      this.link.hidden = true;
      this.caption = make("p", "its-caption");
      host.replaceChildren(controls, this.progress, this.status, this.link, this.caption);
      this.previous.onclick = () => this.show(this.index - 1);
      this.next.onclick = () => this.show(this.index + 1);
      this.select.onchange = () => this.show(Number(this.select.value));
      host.addEventListener("keydown", (event) => {
        if (event.target.closest("select,input,textarea") || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          this.show(this.index + (event.key === "ArrowLeft" ? -1 : 1));
        }
      });
    }
    url(file, hash) {
      const url = new URL(file, this.sourceURL);
      if (hash && location.protocol !== "file:") url.searchParams.set("v", hash.slice(0, 12));
      return url.href;
    }
    update(manifest) {
      const current = this.items[this.index]?.case_id || new URLSearchParams(location.search).get("its_case") || manifest.default_case_id;
      this.manifest = manifest;
      this.items = manifest.cases || [];
      this.select.replaceChildren(
        ...this.items.map((item, index) => {
          const option = make("option", "", item.case_id + (item.status === "ready" ? "" : " · pending"));
          option.value = String(index);
          return option;
        })
      );
      const ready = this.items.filter((item) => item.status === "ready").length;
      this.progress.hidden = ready === this.items.length;
      this.progress.textContent = `${ready} of ${manifest.expected || 10} structure comparisons ready`;
      if (this.items.length)
        this.show(
          Math.max(
            0,
            this.items.findIndex((item) => item.case_id === current)
          )
        );
    }
    show(index) {
      const item = this.items[index];
      if (!item) return;
      this.index = index;
      this.select.value = String(index);
      this.previous.disabled = index === 0;
      this.next.disabled = index === this.items.length - 1;
      this.counter.textContent = `${index + 1} / ${this.items.length}`;
      const generation = ++this.generation;
      this.link.hidden = true;
      this.status.hidden = false;
      this.caption.hidden = true;
      if (item.status !== "ready" || !item.image) {
        this.status.textContent = `${item.case_id}: ${item.pending_reason || "Waiting for verified 100-pose predictions and rendering."}`;
        return;
      }
      this.status.textContent = `Loading ${item.case_id}…`;
      this.link.href = this.url(item.image, item.image_sha256);
      this.caption.textContent =
        "Native green; Astra purple; AF3 blue. Top: experimental receptor; below: actual model receptors. Display uses global alignment; RMSD uses local binding-site alignment." +
        (item.protein_copy_note ? " " + item.protein_copy_note : "");
      this.image.alt = `${item.case_id}: Astra and AF3 side by side, with all 100 poses, confidence rank 1 and the oracle RMSD pose.`;
      this.image.onload = () => {
        if (generation !== this.generation) return;
        this.status.hidden = true;
        this.link.hidden = false;
        this.caption.hidden = false;
        this.preloads = [index - 1, index + 1]
          .map((i) => this.items[i])
          .filter((x) => x?.status === "ready" && x.image)
          .map((x) => {
            const image = new Image();
            image.src = this.url(x.image, x.image_sha256);
            return image;
          });
      };
      this.image.onerror = () => {
        if (generation === this.generation) this.status.textContent = "Image unavailable. Try another case or refresh.";
      };
      this.image.src = this.link.href;
    }
    async refresh() {
      try {
        const response = await fetch(this.sourceURL, { cache: "no-store" });
        if (!response.ok) throw new Error("Unavailable");
        this.update(await response.json());
      } catch (error) {}
      if (!this.manifest?.complete && location.protocol !== "file:")
        setTimeout(() => {
          if (document.visibilityState === "visible") this.refresh();
        }, 30000);
    }
  }
  for (const host of document.querySelectorAll(".its-structure-carousel")) {
    const instance = new ITSCarousel(host);
    instances.push(instance);
    if (window.ITS_STRUCTURE_MANIFEST) instance.update(window.ITS_STRUCTURE_MANIFEST);
    if (location.protocol !== "file:" || !window.ITS_STRUCTURE_MANIFEST) instance.refresh();
  }
  Object.defineProperty(window, "itsStructureCarousels", { value: { instances }, writable: false });
})();
