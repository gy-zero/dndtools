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
  const label = theme === "dark" ? "Dark mode" : "Light mode";
  const nextTheme = theme === "dark" ? "light" : "dark";
  themeButton.textContent = label;
  themeButton.setAttribute("aria-label", label + ". Switch to " + nextTheme + " mode");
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

function renderEffect(container, effect, numbered) {
  const links = effect.links ?? {};
  const terms = [...Object.keys(links), ...(effect.emphasis ?? [])];
  const pattern = terms.length ? new RegExp("(" + terms.join("|") + ")", "g") : null;

  function makeElement(tag, text) {
    const element = document.createElement(tag);
    if (!pattern) {
      element.textContent = text;
      return element;
    }
    for (const part of text.split(pattern)) {
      if (Object.hasOwn(links, part)) {
        const link = document.createElement("a");
        link.href = links[part];
        link.textContent = part;
        if (part === "Monster Manual") link.className = "resource-title";
        element.append(link);
      } else if (effect.emphasis?.includes(part)) {
        const emphasis = document.createElement("strong");
        emphasis.textContent = part;
        element.append(emphasis);
      } else {
        element.append(part);
      }
    }
    return element;
  }

  container.replaceChildren(...effect.paragraphs.map(paragraph => makeElement("p", paragraph)));
  if (effect.items.length) {
    const list = document.createElement(numbered ? "ol" : "ul");
    for (const item of effect.items) {
      const text = numbered ? item.replace(/^\d+\s+/, "") : item;
      list.append(makeElement("li", text));
    }
    container.append(list);
  }
  if (effect.note) container.append(makeElement("p", effect.note));
}

function makeSurgeResult(roll, index) {
  const entry = surgeTable.find(({ start, end }) => start <= roll && roll <= end);
  const section = document.createElement("section");
  section.className = "surge-result";

  const heading = document.createElement("h2");
  heading.textContent = "Surge " + (index + 1) + " · Rolled " + roll + " (" + entry.start + "–" + entry.end + ")";

  const results = document.createElement("div");
  results.className = "results";
  const english = document.createElement("div");
  const chinese = document.createElement("div");
  english.className = chinese.className = "result-card result-text";
  english.lang = "en";
  chinese.lang = "zh-Hant";
  renderEffect(english, entry.en, false);
  renderEffect(chinese, entry.zh, true);
  results.append(english, chinese);
  section.append(heading, results);
  return section;
}

const rollButton = document.querySelector("#roll-button");
if (rollButton) {
  const status = document.querySelector("#roll-status");
  const result = document.querySelector("#surge-result");
  const surgeCount = document.querySelector("#surge-count");

  if (typeof surgeTable === "undefined") {
    status.textContent = "Could not load the surge table. Check that all site files were uploaded.";
  } else if (typeof rollDie !== "function") {
    status.textContent = "Could not load the dice roller. Open index.html from the full package, or reload the page.";
  } else {
    surgeCount.disabled = false;
    rollButton.disabled = false;
    surgeCount.addEventListener("change", () => {
      const count = Number(surgeCount.value);
      rollButton.textContent = count === 1 ? "Roll 1d100" : "Roll 1d100 × " + count;
    });
    rollButton.addEventListener("click", () => {
      const count = Number(surgeCount.value);
      const rolls = Array.from({ length: count }, () => rollDie(100));
      result.replaceChildren(...rolls.map(makeSurgeResult));
      result.hidden = false;
      status.textContent = count === 1 ? "1 surge rolled" : count + " surges rolled";
    });
  }
}
