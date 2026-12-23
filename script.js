"use strict";

// Rejection sampling eliminates modulo bias. Every verse is equally eligible;
// repetitions are intentionally permitted. No weighting, storage, or tracking.
function randomIndex(count, rng = globalThis.crypto) {
  const range = 2 ** 32;
  if (!Number.isSafeInteger(count) || count < 1 || count > range) {
    throw new RangeError("Invalid verse count");
  }
  const cutoff = range - (range % count);
  const draw = new Uint32Array(1);
  do { rng.getRandomValues(draw); } while (draw[0] >= cutoff);
  return draw[0] % count;
}

if (typeof module !== "undefined") {
  module.exports = { randomIndex };
}

if (typeof document !== "undefined") {
  const verse = document.getElementById("verse");
  const reference = document.getElementById("reference");
  const rule = document.getElementById("rule");
  const retry = document.getElementById("retry");
  let dataset = null;
  let selectionPending = false;

  async function showVerse() {
    if (selectionPending) return;
    selectionPending = true;
    retry.hidden = true;

    try {
      if (dataset === null) {
        const response = await fetch("./verses.json", { credentials: "omit" });
        if (!response.ok) throw new Error("Scripture could not be loaded");
        const loaded = await response.json();
        if (loaded.book_count !== 66 || loaded.verses.length !== loaded.source_entry_count - loaded.blank_references.length) {
          throw new Error("Unexpected verse library");
        }
        dataset = loaded.verses;
      }
      const [ref, text] = dataset[randomIndex(dataset.length)];
      verse.textContent = text;
      verse.dataset.length = text.length > 460 ? "very-long" : text.length > 260 ? "long" : text.length > 125 ? "medium" : "short";
      reference.textContent = ref;
      reference.hidden = false;
      rule.hidden = false;
    } catch (error) {
      verse.textContent = "Scripture couldn't be loaded. Please check your connection and try again.";
      verse.dataset.length = "medium";
      reference.hidden = true;
      rule.hidden = true;
      retry.hidden = false;
    } finally {
      selectionPending = false;
    }
  }

  retry.addEventListener("click", showVerse);
  showVerse();
  // Back/forward cache restores the page without re-running scripts.
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) showVerse();
  });
}
