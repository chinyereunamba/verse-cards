(() => {
  const STORAGE_KEY = "a7_verse_cards_v1";
  const CARDS_PER_SHEET = 8;

  const els = {
    stats: document.getElementById("deck-stats"),
    exportPdfBtn: document.getElementById("export-pdf-btn"),
    form: document.getElementById("verse-form"),
    formTitle: document.getElementById("form-title"),
    autoSizeBadge: document.getElementById("auto-size-badge"),
    textInput: document.getElementById("verse-text"),
    charCount: document.getElementById("char-count"),
    refInput: document.getElementById("verse-ref"),
    transInput: document.getElementById("verse-trans"),
    sizeSelect: document.getElementById("verse-size"),
    saveBtn: document.getElementById("save-btn"),
    cancelEditBtn: document.getElementById("cancel-edit-btn"),
    searchInput: document.getElementById("search-input"),
    verseList: document.getElementById("verse-list"),
    exportJsonBtn: document.getElementById("export-json-btn"),
    importJsonInput: document.getElementById("import-json-input"),
    resetBtn: document.getElementById("reset-btn"),
    toggleCutLines: document.getElementById("toggle-cut-lines"),
    toggleSprig: document.getElementById("toggle-sprig"),
    zoomSelect: document.getElementById("zoom-select"),
    previewPane: document.getElementById("preview-pane"),
    scaleWrap: document.getElementById("sheets-scale-wrap"),
    sheetsContainer: document.getElementById("sheets-container"),
  };

  let verses = loadVerses();
  let editingId = null;
  let searchQuery = "";

  function cloneDefaults() {
    const src = Array.isArray(window.DEFAULT_VERSES) ? window.DEFAULT_VERSES : [];
    return src.map((v, idx) => ({
      id: v.id || `v-${idx + 1}`,
      text: String(v.text || ""),
      reference: String(v.reference || ""),
      translation: String(v.translation || ""),
      size: v.size || "auto",
    }));
  }

  function loadVerses() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return cloneDefaults();
      return parsed.map((v, idx) => ({
        id: v.id || `v-${Date.now()}-${idx}`,
        text: String(v.text || ""),
        reference: String(v.reference || ""),
        translation: String(v.translation || ""),
        size: ["auto", "short", "med", "long", "xlarge"].includes(v.size) ? v.size : "auto",
      }));
    } catch {
      return cloneDefaults();
    }
  }

  function saveVerses() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(verses));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  function inferSize(text) {
    const len = text.trim().length;
    if (len <= 200) return "short";
    // if (len <= ) return "med";
    if (len <= 260) return "long";
    return "xlarge";
  }

  function sizeLabel(size) {
    switch (size) {
      case "short": return "Short";
      case "med": return "Medium";
      case "long": return "Long";
      case "xlarge": return "X-Large";
      default: return "Auto";
    }
  }

  function resolveSize(verse) {
    return verse.size && verse.size !== "auto" ? verse.size : inferSize(verse.text);
  }

  function updateFormMeta() {
    const text = els.textInput.value;
    els.charCount.textContent = String(text.length);
    const inferred = inferSize(text);
    const selected = els.sizeSelect.value;
    els.autoSizeBadge.textContent =
      selected === "auto"
        ? `Auto: ${sizeLabel(inferred)}`
        : `Fixed: ${sizeLabel(selected)}`;
  }

  function resetForm() {
    editingId = null;
    els.formTitle.textContent = "Add New Verse";
    els.saveBtn.textContent = "Add Card";
    els.cancelEditBtn.hidden = true;
    els.textInput.value = "";
    els.refInput.value = "";
    els.transInput.value = "";
    els.sizeSelect.value = "auto";
    updateFormMeta();
    render();
  }

  function startEdit(id) {
    const verse = verses.find((v) => v.id === id);
    if (!verse) return;
    editingId = id;
    els.formTitle.textContent = `Edit: ${verse.reference || "Card"}`;
    els.saveBtn.textContent = "Save Changes";
    els.cancelEditBtn.hidden = false;
    els.textInput.value = verse.text;
    els.refInput.value = verse.reference;
    els.transInput.value = verse.translation;
    els.sizeSelect.value = verse.size || "auto";
    updateFormMeta();
    render();
    els.textInput.focus();
  }

  function deleteVerse(id) {
    verses = verses.filter((v) => v.id !== id);
    if (editingId === id) {
      editingId = null;
      els.formTitle.textContent = "Add New Verse";
      els.saveBtn.textContent = "Add Card";
      els.cancelEditBtn.hidden = true;
      els.form.reset();
      updateFormMeta();
    }
    saveVerses();
    render();
  }

  function moveVerse(index, delta) {
    const target = index + delta;
    if (target < 0 || target >= verses.length) return;
    const [moved] = verses.splice(index, 1);
    verses.splice(target, 0, moved);
    saveVerses();
    render();
  }

  function createCardElement(verse) {
    const cell = document.createElement("div");
    cell.className = "card-cell";

    const frame = document.createElement("div");
    frame.className = "card-frame" + (verse.id === editingId ? " is-selected" : "");
    frame.title = "Click to edit this verse";
    frame.addEventListener("click", () => startEdit(verse.id));

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "sprig");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#sprig");
    svg.appendChild(use);

    const box = document.createElement("div");
    box.className = `content-box size-${resolveSize(verse)}`;

    const p = document.createElement("p");
    p.className = "verse-text";
    p.textContent = verse.text;

    const refRow = document.createElement("div");
    refRow.className = "ref-row";

    const refSpan = document.createElement("span");
    refSpan.className = "ref-script";
    refSpan.textContent = verse.reference;
    refRow.appendChild(refSpan);

    if (verse.translation.trim()) {
      const transSpan = document.createElement("span");
      transSpan.className = "trans-note";
      transSpan.textContent = verse.translation.trim();
      refRow.appendChild(transSpan);
    }

    box.append(p, refRow);
    frame.append(svg, box);
    cell.appendChild(frame);
    return cell;
  }

  function renderSheets() {
    els.sheetsContainer.innerHTML = "";
    const showCutLines = els.toggleCutLines.checked;
    const showSprig = els.toggleSprig.checked;

    if (verses.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state no-print";
      empty.textContent = "No verse cards yet. Add a verse on the left to generate A7 printable sheets.";
      els.sheetsContainer.appendChild(empty);
      return;
    }

    const totalSheets = Math.ceil(verses.length / CARDS_PER_SHEET);
    for (let s = 0; s < totalSheets; s++) {
      const sheet = document.createElement("section");
      sheet.className = "sheet";
      sheet.setAttribute("aria-label", `Sheet ${s + 1}`);

      const grid = document.createElement("div");
      grid.className = "sheet-grid";
      if (!showCutLines) grid.classList.add("hide-cut-lines");
      if (!showSprig) grid.classList.add("hide-sprig");

      const slice = verses.slice(s * CARDS_PER_SHEET, (s + 1) * CARDS_PER_SHEET);
      for (const verse of slice) {
        grid.appendChild(createCardElement(verse));
      }

      // Pad remaining A7 grid slots so cut guides stay consistent
      for (let pad = slice.length; pad < CARDS_PER_SHEET; pad++) {
        const emptyCell = document.createElement("div");
        emptyCell.className = "card-cell empty-cell";
        grid.appendChild(emptyCell);
      }

      sheet.appendChild(grid);
      els.sheetsContainer.appendChild(sheet);
    }
  }

  function renderList() {
    els.verseList.innerHTML = "";
    const q = searchQuery.trim().toLowerCase();

    verses.forEach((verse, idx) => {
      if (q) {
        const hay = `${verse.reference} ${verse.translation} ${verse.text}`.toLowerCase();
        if (!hay.includes(q)) return;
      }

      const li = document.createElement("li");
      li.className = "verse-item" + (verse.id === editingId ? " is-editing" : "");

      const top = document.createElement("div");
      top.className = "verse-item-top";

      const title = document.createElement("div");
      title.className = "verse-item-title";

      const num = document.createElement("span");
      num.className = "verse-item-num";
      num.textContent = `#${idx + 1}`;

      const ref = document.createElement("span");
      ref.textContent = verse.reference || "(Untitled)";
      title.append(num, ref);

      if (verse.translation) {
        const tr = document.createElement("span");
        tr.className = "verse-item-trans";
        tr.textContent = verse.translation;
        title.appendChild(tr);
      }

      const actions = document.createElement("div");
      actions.className = "verse-item-actions";

      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "icon-btn";
      upBtn.textContent = "↑";
      upBtn.title = "Move up";
      upBtn.disabled = idx === 0;
      upBtn.addEventListener("click", () => moveVerse(idx, -1));

      const downBtn = document.createElement("button");
      downBtn.type = "button";
      downBtn.className = "icon-btn";
      downBtn.textContent = "↓";
      downBtn.title = "Move down";
      downBtn.disabled = idx === verses.length - 1;
      downBtn.addEventListener("click", () => moveVerse(idx, 1));

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "icon-btn";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => startEdit(verse.id));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-btn delete";
      delBtn.textContent = "✕";
      delBtn.title = "Delete card";
      delBtn.addEventListener("click", () => deleteVerse(verse.id));

      actions.append(upBtn, downBtn, editBtn, delBtn);
      top.append(title, actions);

      const snippet = document.createElement("p");
      snippet.className = "verse-item-snippet";
      snippet.textContent = verse.text;

      li.append(top, snippet);
      els.verseList.appendChild(li);
    });
  }

  function applyZoom() {
    const mode = els.zoomSelect.value;
    const container = els.sheetsContainer;
    const wrap = els.scaleWrap;

    // Reset transform to measure natural size
    wrap.style.transform = "none";
    wrap.style.width = "auto";
    wrap.style.height = "auto";

    if (verses.length === 0) return;

    let scale = 1;
    if (mode === "fit") {
      const availWidth = Math.max(320, els.previewPane.clientWidth - 48);
      const naturalWidth = container.scrollWidth;
      if (naturalWidth > 0) {
        scale = Math.min(1, availWidth / naturalWidth);
      }
    } else {
      scale = parseFloat(mode) || 1;
    }

    if (scale < 0.999) {
      const w = container.scrollWidth;
      const h = container.scrollHeight;
      wrap.style.transform = `scale(${scale})`;
      wrap.style.width = `${w * scale}px`;
      wrap.style.height = `${h * scale}px`;
    }
  }

  function render() {
    const sheetCount = Math.ceil(verses.length / CARDS_PER_SHEET);
    els.stats.textContent = `${verses.length} card${verses.length === 1 ? "" : "s"} · ${sheetCount} A4 sheet${sheetCount === 1 ? "" : "s"}`;
    renderList();
    renderSheets();
    requestAnimationFrame(applyZoom);
  }

  // Event listeners
  els.textInput.addEventListener("input", updateFormMeta);
  els.sizeSelect.addEventListener("change", updateFormMeta);

  els.form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = els.textInput.value.trim();
    const reference = els.refInput.value.trim();
    const translation = els.transInput.value.trim();
    const size = els.sizeSelect.value;
    if (!text || !reference) return;

    if (editingId) {
      const target = verses.find((v) => v.id === editingId);
      if (target) {
        target.text = text;
        target.reference = reference;
        target.translation = translation;
        target.size = size;
      }
    } else {
      verses.push({
        id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        reference,
        translation,
        size,
      });
    }

    saveVerses();
    resetForm();
  });

  els.cancelEditBtn.addEventListener("click", resetForm);

  els.searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderList();
  });

  els.toggleCutLines.addEventListener("change", renderSheets);
  els.toggleSprig.addEventListener("change", renderSheets);
  els.zoomSelect.addEventListener("change", applyZoom);
  window.addEventListener("resize", applyZoom);

  els.exportPdfBtn.addEventListener("click", () => {
    window.print();
  });

  els.exportJsonBtn.addEventListener("click", () => {
    const payload = JSON.stringify(verses, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "a7-bible-verses.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  els.importJsonInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error("Expected a JSON array.");
      verses = parsed
        .filter((v) => v && typeof v.text === "string" && v.text.trim())
        .map((v, idx) => ({
          id: v.id || `v-${Date.now()}-${idx}`,
          text: v.text.trim(),
          reference: String(v.reference || "").trim(),
          translation: String(v.translation || "").trim(),
          size: ["auto", "short", "med", "long", "xlarge"].includes(v.size) ? v.size : "auto",
        }));
      saveVerses();
      resetForm();
    } catch (err) {
      alert(`Could not import JSON: ${err.message}`);
    } finally {
      e.target.value = "";
    }
  });

  els.resetBtn.addEventListener("click", () => {
    if (!confirm("Reset all cards back to the original 23 verses?")) return;
    verses = cloneDefaults();
    saveVerses();
    resetForm();
  });

  updateFormMeta();
  render();
})();

