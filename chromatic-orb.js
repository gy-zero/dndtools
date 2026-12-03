const orbSettings = document.querySelector("#orb-settings");
const orbLevel = document.querySelector("#orb-level");
const orbType = document.querySelector("#orb-type");
const orbBonus = document.querySelector("#orb-bonus");
const orbPreview = document.querySelector("#orb-preview");
const attackForm = document.querySelector("#orb-attack");
const orbTarget = document.querySelector("#orb-target");
const orbMode = document.querySelector("#orb-mode");
const orbHistory = document.querySelector("#orb-history");
const orbStatus = document.querySelector("#orb-status");
const outcomeButtons = document.querySelector("#orb-outcome");
const leapButton = document.querySelector("#orb-leap");
const resetButton = document.querySelector("#orb-reset");

for (let bonus = 1; bonus <= 40; bonus++) {
  orbBonus.add(new Option(String(bonus), String(bonus)));
}

let targeted = new Set();
let damageOutput;

function renderOrbPreview() {
  const level = Number(orbLevel.value);
  orbPreview.textContent = (level + 2) + "d8 " + orbType.value
    + " · Up to " + level + (level === 1 ? " leap" : " leaps");
}

function openTargetForm() {
  const isLeap = targeted.size > 0;
  orbStatus.textContent = isLeap
    ? "Choose a new target within 9.14 m (30 ft.) of the last target."
    : "Choose your first target.";
  orbTarget.value = "";
  orbTarget.setCustomValidity("");
  orbMode.value = "normal";
  attackForm.hidden = false;
  leapButton.hidden = true;
  if (isLeap) orbTarget.focus();
}

function resolveDamage(hit, critical = false) {
  outcomeButtons.hidden = true;
  if (!hit) {
    damageOutput.textContent = "Miss · 0 damage";
    orbStatus.textContent = "Cast ended. The attack missed.";
    return;
  }

  const level = Number(orbLevel.value);
  const diceCount = (level + 2) * (critical ? 2 : 1);
  const dice = Array.from({ length: diceCount }, () => rollDie(8));
  const total = dice.reduce((sum, die) => sum + die, 0);
  const matches = [...new Set(dice.filter((die, index) => dice.indexOf(die) !== index))];
  damageOutput.textContent = (critical ? "Critical hit · " : "")
    + total + " " + orbType.value + " (" + diceCount + "d8: " + dice.join(", ") + ")";

  if (!matches.length) {
    orbStatus.textContent = "Cast ended. No matching damage dice.";
  } else {
    damageOutput.textContent += " · Matching dice: " + matches.join(", ");
    if (targeted.size > level) {
      orbStatus.textContent = "Cast ended. Leap limit reached.";
    } else {
      orbStatus.textContent = "Matching damage dice. The orb can leap.";
      leapButton.hidden = false;
    }
  }
}

orbLevel.addEventListener("change", renderOrbPreview);
orbType.addEventListener("change", renderOrbPreview);
orbTarget.addEventListener("input", () => orbTarget.setCustomValidity(""));

attackForm.addEventListener("submit", event => {
  event.preventDefault();
  if (attackForm.hidden) return;
  const name = orbTarget.value.trim().replace(/\s+/g, " ");
  const key = name.toLowerCase();
  if (!name || targeted.has(key)) {
    orbTarget.setCustomValidity(name
      ? "This target has already been attacked by this cast."
      : "Enter a target name.");
    orbTarget.reportValidity();
    return;
  }
  targeted.add(key);
  orbSettings.disabled = true;
  attackForm.hidden = true;
  resetButton.hidden = false;

  const dice = [rollDie(20)];
  if (orbMode.value !== "normal") dice.push(rollDie(20));
  const natural = orbMode.value === "disadvantage" ? Math.min(...dice) : Math.max(...dice);
  const attackTotal = natural + Number(orbBonus.value);

  const card = document.createElement("li");
  card.className = "result-card";
  const heading = document.createElement("strong");
  heading.textContent = "Target " + targeted.size + " · " + name;
  const attackOutput = document.createElement("p");
  attackOutput.textContent = "Attack: " + attackTotal + " (d20: " + dice.join(", ") + ")";
  damageOutput = document.createElement("p");
  card.append(heading, attackOutput, damageOutput);
  orbHistory.append(card);

  if (natural === 1) {
    resolveDamage(false);
  } else if (natural === 20) {
    resolveDamage(true, true);
  } else {
    orbStatus.textContent = "Did the attack hit?";
    outcomeButtons.hidden = false;
  }
});

document.querySelector("#orb-hit").addEventListener("click", () => resolveDamage(true));
document.querySelector("#orb-miss").addEventListener("click", () => resolveDamage(false));
leapButton.addEventListener("click", openTargetForm);
resetButton.addEventListener("click", () => {
  targeted.clear();
  damageOutput = undefined;
  orbHistory.replaceChildren();
  orbSettings.disabled = false;
  outcomeButtons.hidden = true;
  resetButton.hidden = true;
  openTargetForm();
  orbLevel.focus();
});

if (typeof rollDie === "function") {
  renderOrbPreview();
  openTargetForm();
} else {
  orbSettings.disabled = true;
  orbStatus.textContent = "Could not load the dice roller. Check that all site files were uploaded.";
}
