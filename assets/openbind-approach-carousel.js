/* Reviewed OpenBind examples, using existing Astra-only ChimeraX panels. */
(() => {
  "use strict";
  const script = document.currentScript;
  const defaultURL = new URL("openbind_approach_examples/manifest.json", script?.src || location.href);
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const instances = [];
  class ApproachCarousel {
    constructor(host) {
      this.host = host;
      this.items = [];
      this.index = 0;
      this.generation = 0;
      this.preloads = [];
      this.initialCase = new URLSearchParams(location.search).get("approach");
      this.initialScroll = Boolean(this.initialCase && location.hash === "#openbind-approaches");
      this.sourceURL = host.dataset.manifest ? new URL(host.dataset.manifest, location.href) : defaultURL;
      host.tabIndex = 0;
      host.setAttribute("role", "group");
      host.setAttribute("aria-roledescription", "image carousel");
      host.setAttribute("aria-label", "How Astra approached three OpenBind examples");
      const controls = make("div", "approach-controls");
      this.previous = make("button", "", "← Previous");
      this.previous.type = "button";
      this.next = make("button", "", "Next →");
      this.next.type = "button";
      this.select = make("select");
      this.select.setAttribute("aria-label", "Select Astra approach example");
      this.counter = make("span", "approach-counter");
      this.counter.setAttribute("aria-live", "polite");
      controls.append(this.previous, this.select, this.counter, this.next);
      this.status = make("p", "approach-status", "Loading reviewed examples…");
      const layout = make("div", "approach-layout");
      const visual = make("div", "approach-visual");
      this.link = make("a", "approach-zoom");
      this.link.target = "_blank";
      this.link.rel = "noopener";
      this.image = make("img", "approach-image");
      this.image.decoding = "async";
      this.link.append(this.image);
      this.annotation = make("p", "approach-annotation");
      visual.append(this.link, this.annotation);
      const text = make("div", "approach-text");
      this.title = make("h3", "approach-title");
      this.stats = make("p", "approach-stats");
      this.outcome = make("p", "approach-outcome");
      this.authorNote = make("p", "approach-author-note");
      this.annotationContext = make("p", "approach-context");
      const quoteTitle = make("p", "approach-quote-title", "Astra");
      this.quotes = make("div", "approach-quotes");
      const all = make("a", "approach-all", "All 50 structure comparisons ↑");
      all.href = "#openbind-structures";
      text.append(this.title, this.stats, this.outcome, this.authorNote, this.annotationContext, quoteTitle, this.quotes, all);
      layout.append(visual, text);
      host.replaceChildren(controls, this.status, layout);
      this.previous.onclick = () => this.show(this.index - 1);
      this.next.onclick = () => this.show(this.index + 1);
      this.select.onchange = () => this.show(Number(this.select.value));
      host.addEventListener("keydown", (event) => {
        if (event.target.closest("select,input,textarea") || event.ctrlKey || event.altKey || event.metaKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          this.show(this.index + (event.key === "ArrowLeft" ? -1 : 1));
        }
      });
    }
    url(path) {
      return new URL(path, this.sourceURL).href;
    }
    update(manifest) {
      const selected = this.items[this.index]?.case_id || this.initialCase;
      this.manifest = manifest;
      this.items = (manifest.cases || []).filter((item) => item.status === "ready" && item.image);
      this.select.replaceChildren(
        ...this.items.map((item, index) => {
          const option = make("option", "", `${item.case_id} · ${item.title}`);
          option.value = String(index);
          return option;
        })
      );
      if (this.items.length)
        this.show(
          Math.max(
            0,
            this.items.findIndex((item) => item.case_id === selected)
          )
        );
      else {
        this.previous.disabled = this.next.disabled = this.select.disabled = true;
        this.link.hidden = true;
      }
    }
    show(index) {
      const item = this.items[index];
      if (!item) return;
      if (this.initialScroll && item.case_id === this.initialCase) {
        for (let ancestor = this.host.parentElement; ancestor; ancestor = ancestor.parentElement)
          if (ancestor.tagName === "DETAILS") ancestor.open = true;
      }
      this.index = index;
      this.select.value = String(index);
      this.previous.disabled = index === 0;
      this.next.disabled = index === this.items.length - 1;
      this.counter.textContent = `${index + 1} / ${this.items.length}`;
      this.status.hidden = false;
      this.status.textContent = `Loading ${item.case_id}…`;
      this.title.textContent = item.description;
      const top = item.confidence_top1,
        best = item.oracle_rmsd;
      this.stats.textContent = `Rank 1: ${top.rmsd.toFixed(2)} Å · Best of ten: ${best.rmsd.toFixed(2)} Å (rank ${best.rank})`;
      this.outcome.textContent = item.outcome;
      this.annotation.textContent = item.annotation_note;
      this.authorNote.hidden = !item.author_note;
      this.authorNote.replaceChildren();
      if (item.author_note) this.authorNote.append(make("strong", "", item.author_note));
      this.annotationContext.hidden = !item.annotation_context;
      this.annotationContext.textContent = item.annotation_context || "";
      this.quotes.replaceChildren(...item.quotes.map((quote) => make("blockquote", "", quote.text)));
      this.link.href = this.url(item.image);
      this.link.hidden = true;
      this.image.alt = `${item.case_id}: Astra’s ten redocking poses in purple, with native ligands in green; rank 1 is thicker.`;
      const generation = ++this.generation;
      this.image.onload = () => {
        if (generation !== this.generation) return;
        this.status.hidden = true;
        this.link.hidden = false;
        if (this.initialScroll && item.case_id === this.initialCase) {
          this.initialScroll = false;
          this.host.scrollIntoView({ block: "start" });
        }
        this.preloads = [index - 1, index + 1]
          .filter((i) => this.items[i])
          .map((i) => {
            const image = new Image();
            image.src = this.url(this.items[i].image);
            return image;
          });
      };
      this.image.onerror = () => {
        if (generation === this.generation) this.status.textContent = "This structure image is unavailable. Try another example or refresh.";
      };
      this.image.src = this.link.href;
    }
  }
  for (const host of document.querySelectorAll(".openbind-approach-carousel")) {
    const instance = new ApproachCarousel(host);
    instances.push(instance);
    if (window.OPENBIND_APPROACH_MANIFEST) instance.update(window.OPENBIND_APPROACH_MANIFEST);
    if (location.protocol !== "file:" || !window.OPENBIND_APPROACH_MANIFEST)
      fetch(instance.sourceURL, { cache: "no-store" })
        .then((response) => {
          if (!response.ok) throw new Error("Unavailable");
          return response.json();
        })
        .then((value) => instance.update(value))
        .catch(() => {});
  }
  const pairs = [];
  function renderPair(host, manifest, sourceURL) {
    const specifications = [
      { id: "A71EV2A-x0309a", title: "Recalled site, wrong fragment pocket", quotes: [0, 1] },
      { id: "A71EV2A-x1180a", title: "Reports no recall; rank 1 succeeds", quotes: [1, 0] },
    ];
    const cards = specifications.map((spec) => {
      const item = (manifest.cases || []).find((entry) => entry.case_id === spec.id && entry.status === "ready");
      const card = make("section", "approach-pair-card");
      card.dataset.caseId = spec.id;
      const title = make("h3", "approach-pair-title", spec.title);
      title.setAttribute("data-toc-skip", "");
      card.append(title);
      if (!item) {
        card.append(make("p", "approach-status", "Reviewed example unavailable."));
        return card;
      }
      const stats = make(
        "p",
        "approach-stats",
        `${item.case_id} · Rank 1: ${item.confidence_top1.rmsd.toFixed(2)} Å · Best of ten: ${item.oracle_rmsd.rmsd.toFixed(2)} Å`
      );
      const zoom = make("a", "approach-zoom");
      zoom.href = new URL(item.image, sourceURL).href;
      zoom.target = "_blank";
      zoom.rel = "noopener";
      const image = make("img", "approach-pair-image");
      image.src = zoom.href;
      image.loading = "lazy";
      image.decoding = "async";
      image.alt = `${item.case_id}: current Astra redocking predictions in purple and native ligand in green${
        item.image_kind === "annotated_chimerax" ? ", with His15 and Cys104 labeled in amber" : ""
      }.`;
      zoom.append(image);
      card.append(stats, zoom, make("p", "approach-annotation", item.annotation_note));
      if (item.author_note) {
        const note = make("p", "approach-author-note");
        note.append(make("strong", "", item.author_note));
        card.append(note);
      }
      card.append(make("p", "approach-quote-title", "Astra"));
      const quotes = make("div", "approach-quotes");
      for (const index of spec.quotes) quotes.append(make("blockquote", "", item.quotes[index].text));
      card.append(quotes);
      return card;
    });
    host.replaceChildren(...cards);
  }
  for (const host of document.querySelectorAll(".openbind-approach-pair")) {
    const sourceURL = host.dataset.manifest ? new URL(host.dataset.manifest, location.href) : defaultURL;
    host.setAttribute("role", "group");
    host.setAttribute("aria-label", "Two Astra docking approaches: recalled site and geometry-led search");
    pairs.push(host);
    if (window.OPENBIND_APPROACH_MANIFEST) renderPair(host, window.OPENBIND_APPROACH_MANIFEST, sourceURL);
    if (location.protocol !== "file:" || !window.OPENBIND_APPROACH_MANIFEST)
      fetch(sourceURL, { cache: "no-store" })
        .then((response) => {
          if (!response.ok) throw new Error("Unavailable");
          return response.json();
        })
        .then((value) => renderPair(host, value, sourceURL))
        .catch(() => {
          if (!host.childElementCount) host.append(make("p", "approach-status", "Reviewed examples unavailable."));
        });
  }
  Object.defineProperty(window, "openbindApproachCarousels", { value: { instances }, writable: false });
  Object.defineProperty(window, "openbindApproachPairs", { value: { instances: pairs }, writable: false });
})();
