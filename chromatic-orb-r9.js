const orbSettings = document.querySelector("#orb-settings");
const orbLevel = document.querySelector("#orb-level");
const orbBonus = document.querySelector("#orb-bonus");
const orbPreview = document.querySelector("#orb-preview");
const attackForm = document.querySelector("#orb-attack");
const orbMode = document.querySelector("#orb-mode");
const orbHistory = document.querySelector("#orb-history");
const orbStatus = document.querySelector("#orb-status");
const hitButton = document.querySelector("#orb-hit");
const outcomeButtons = document.querySelector("#orb-outcome");
const leapButton = document.querySelector("#orb-leap");
const resetButton = document.querySelector("#orb-reset");

for (let bonus = 1; bonus <= 40; bonus++) {
  orbBonus.add(new Option(String(bonus), String(bonus)));
}

let damageOutput;
let orbCritical = false;

function renderOrbPreview() {
  const level = Number(orbLevel.value);
  orbPreview.textContent = (level + 2) + "d8"
    + " · Up to " + level + (level === 1 ? " leap" : " leaps");
}

function openTargetForm() {
  const nextTarget = orbHistory.children.length + 1;
  orbStatus.textContent = nextTarget === 1
    ? "Target 1 · Choose your first target."
    : "Target " + nextTarget + " · Choose a different creature within 9.14 m (30 ft.) of the last target that this cast hasn’t targeted yet.";
  orbMode.value = "normal";
  attackForm.hidden = false;
  leapButton.hidden = true;
  if (nextTarget > 1) orbMode.focus();
}

function resolveDamage(hit) {
  if (outcomeButtons.hidden) return;
  outcomeButtons.hidden = true;
  if (!hit) {
    damageOutput.textContent = "Miss · 0 damage";
    orbStatus.textContent = "Cast ended. The attack missed.";
    return;
  }

  const level = Number(orbLevel.value);
  const diceCount = (level + 2) * (orbCritical ? 2 : 1);
  const dice = Array.from({ length: diceCount }, () => rollDie(8));
  const total = dice.reduce((sum, die) => sum + die, 0);
  const matches = [...new Set(dice.filter((die, index) => dice.indexOf(die) !== index))];
  damageOutput.textContent = (orbCritical ? "Critical hit · " : "")
    + total + " damage (" + diceCount + "d8: " + dice.join(", ") + ")";

  if (!matches.length) {
    orbStatus.textContent = "Cast ended. No matching damage dice.";
  } else {
    damageOutput.textContent += " · Matching dice: " + matches.join(", ");
    if (orbHistory.children.length > level) {
      orbStatus.textContent = "Cast ended. Leap limit reached.";
    } else {
      orbStatus.textContent = "Matching damage dice. The orb can leap.";
      leapButton.hidden = false;
    }
  }
}

orbLevel.addEventListener("change", renderOrbPreview);

attackForm.addEventListener("submit", event => {
  event.preventDefault();
  if (attackForm.hidden) return;
  orbSettings.disabled = true;
  attackForm.hidden = true;
  resetButton.hidden = false;

  const { selected, dice } = rollSpellAttack(orbMode.value);
  const attackTotal = selected + Number(orbBonus.value);
  orbCritical = selected === 20;

  const card = document.createElement("li");
  card.className = "result-card";
  const heading = document.createElement("strong");
  heading.textContent = "Target " + (orbHistory.children.length + 1);
  const attackOutput = document.createElement("p");
  showNaturalRoll(attackOutput, selected, "Attack: " + attackTotal + " (d20: " + dice.join(", ") + ")");
  damageOutput = document.createElement("p");
  card.append(heading, attackOutput, damageOutput);
  orbHistory.append(card);

  hitButton.textContent = orbCritical ? "Hit · Roll Critical Damage" : "Hit · Roll Damage";
  orbStatus.textContent = "Did the attack hit?";
  outcomeButtons.hidden = false;
});

hitButton.addEventListener("click", () => resolveDamage(true));
document.querySelector("#orb-miss").addEventListener("click", () => resolveDamage(false));
leapButton.addEventListener("click", openTargetForm);
resetButton.addEventListener("click", () => {
  damageOutput = undefined;
  orbCritical = false;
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
