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

const rollButton = document.querySelector("#roll-button");
if (rollButton) {
  const status = document.querySelector("#roll-status");
  const result = document.querySelector("#surge-result");
  const english = document.querySelector("#result-en");
  const chinese = document.querySelector("#result-zh");

  if (typeof surgeTable === "undefined") {
    status.textContent = "無法載入效果表，請確認網站檔案已完整上傳。";
  } else {
    rollButton.disabled = false;
    rollButton.addEventListener("click", () => {
      const roll = rollD100();
      const entry = surgeTable.find(({ start, end }) => start <= roll && roll <= end);
      status.textContent = "擲出 " + roll + "（效果區間 " + entry.start + "–" + entry.end + "）";
      english.textContent = entry.en;
      chinese.textContent = entry.zh;
      result.hidden = false;
    });
  }
}
