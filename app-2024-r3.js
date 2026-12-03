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

function rollDie(sides) {
  const number = new Uint32Array(1);
  // Reject the tail so each remainder has exactly the same number of inputs.
  const limit = Math.floor(2 ** 32 / sides) * sides;
  do {
    crypto.getRandomValues(number);
  } while (number[0] >= limit);
  return number[0] % sides + 1;
}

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
      const roll = rollDie(100);
      const entry = surgeTable.find(({ start, end }) => start <= roll && roll <= end);
      status.textContent = "Rolled " + roll + " (result range " + entry.start + "–" + entry.end + ")";
      renderEffect(english, entry.en, false);
      renderEffect(chinese, entry.zh, true);
      result.hidden = false;
    });
  }
}
