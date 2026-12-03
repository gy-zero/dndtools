const themeKey = "dnd-tools.theme";
const themeButton = document.querySelector(".theme-toggle");
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");

function readTheme() {
  try {
    const saved = localStorage.getItem(themeKey);
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    return null;
  }
}

let selectedTheme = readTheme();

function applyTheme() {
  const theme = selectedTheme ?? (systemTheme.matches ? "dark" : "light");
  document.documentElement.dataset.theme = theme;
  themeButton.setAttribute("aria-pressed", String(theme === "dark"));
}

applyTheme();
systemTheme.addEventListener("change", applyTheme);

themeButton.addEventListener("click", () => {
  selectedTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme();
  try {
    localStorage.setItem(themeKey, selectedTheme);
  } catch {
    // The toggle still works on this page if browser storage is unavailable.
  }
});

function rollD100() {
  const number = new Uint32Array(1);
  // Reject the tail so each remainder has exactly the same number of inputs.
  const limit = Math.floor(2 ** 32 / 100) * 100;
  do {
    crypto.getRandomValues(number);
  } while (number[0] >= limit);
  return number[0] % 100 + 1;
}

function renderEffect(container, effect, numbered) {
  container.replaceChildren();
  for (const paragraph of effect.paragraphs) {
    const element = document.createElement("p");
    element.textContent = paragraph;
    container.append(element);
  }
  if (effect.items.length) {
    const list = document.createElement(numbered ? "ol" : "ul");
    for (const item of effect.items) {
      const element = document.createElement("li");
      element.textContent = numbered ? item.replace(/^\d+\s+/, "") : item;
      list.append(element);
    }
    container.append(list);
  }
}

const rollButton = document.querySelector("#roll-button");
if (rollButton) {
  const status = document.querySelector("#roll-status");
  const result = document.querySelector("#surge-result");
  const english = document.querySelector("#result-en");
  const chinese = document.querySelector("#result-zh");

  if (typeof surgeTable === "undefined") {
    status.textContent = "Could not load the surge table. Check that all site files were uploaded.";
  } else {
    rollButton.disabled = false;
    rollButton.addEventListener("click", () => {
      const roll = rollD100();
      const entry = surgeTable.find(({ start, end }) => start <= roll && roll <= end);
      status.textContent = "Rolled " + roll + " (result range " + entry.start + "–" + entry.end + ")";
      renderEffect(english, entry.en, false);
      renderEffect(chinese, entry.zh, true);
      result.hidden = false;
    });
  }
}
