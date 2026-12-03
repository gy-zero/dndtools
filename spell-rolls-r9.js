const spellSettings = {
  "steel-wind-strike": { label: "Target", max: 5, initialCount: 5, damageDice: 6 },
  "spellfire-flare": { label: "Blast", max: 9, initialCount: 1, damageDice: 2 },
};

const spell = spellSettings[document.querySelector("[data-spell]").dataset.spell];
const bonusPicker = document.querySelector("#attack-bonus");
const spellStatus = document.querySelector("#spell-status");
const countPicker = document.querySelector("#spell-count");
const attackList = document.querySelector("#attack-rows");
const damageList = document.querySelector("#damage-rows");
const attackButton = document.querySelector("#roll-attacks");
const damageButton = document.querySelector("#roll-damage");
const damageTotal = document.querySelector("#damage-total");
const spellRows = [];

function makeRow(label, resultLabel) {
  const row = document.createElement("li");
  const title = document.createElement("strong");
  const controls = document.createElement("div");
  const output = document.createElement("output");

  title.textContent = label;
  controls.className = "row-controls";
  output.setAttribute("aria-label", label + " " + resultLabel);
  output.textContent = "—";
  row.append(title, output, controls);
  return { row, controls, output };
}

function addCheckbox(controls, rowLabel, text) {
  const label = document.createElement("label");
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.setAttribute("aria-label", rowLabel + ": " + text);
  label.append(checkbox, text);
  controls.append(label);
  return checkbox;
}

function addRollRow(index) {
  const label = spell.label + " " + (index + 1);
  const attack = makeRow(label, "attack roll");
  const advantage = addCheckbox(attack.controls, label, "Advantage");
  const disadvantage = addCheckbox(attack.controls, label, "Disadvantage");

  advantage.addEventListener("change", () => {
    if (advantage.checked) disadvantage.checked = false;
  });
  disadvantage.addEventListener("change", () => {
    if (disadvantage.checked) advantage.checked = false;
  });

  const damage = makeRow(label, "damage roll");
  const rollDamage = addCheckbox(damage.controls, label, "Roll damage");
  const crit = addCheckbox(damage.controls, label, "Crit");
  const includeTotal = damageTotal ? addCheckbox(damage.controls, label, "Total") : null;
  const entry = { attack, damage, advantage, disadvantage, rollDamage, crit, includeTotal, attackRoll: null, manualCrit: false, damageValue: 0 };

  rollDamage.addEventListener("change", () => {
    if (!rollDamage.checked) {
      entry.damageValue = 0;
      damage.output.textContent = "—";
      updateTotal();
    }
    updateDamageButton();
  });
  crit.addEventListener("change", () => {
    entry.manualCrit = crit.checked;
  });
  includeTotal?.addEventListener("change", updateTotal);

  attackList.append(attack.row);
  damageList.append(damage.row);
  spellRows.push(entry);
}

function updateTotal() {
  if (!damageTotal) return;
  const total = spellRows.reduce((sum, entry) => (
    entry.includeTotal.checked ? sum + entry.damageValue : sum
  ), 0);
  damageTotal.textContent = total + " Radiant";
}

function updateDamageButton() {
  damageButton.disabled = typeof rollDie !== "function" || !spellRows.some(entry => entry.rollDamage.checked);
}

function syncRollRows() {
  const count = Number(countPicker.value);
  while (spellRows.length > count) {
    const entry = spellRows.pop();
    entry.attack.row.remove();
    entry.damage.row.remove();
  }
  while (spellRows.length < count) addRollRow(spellRows.length);
  updateDamageButton();
  updateTotal();
}

for (let count = 1; count <= spell.max; count++) {
  countPicker.add(new Option(String(count), String(count)));
}
countPicker.value = String(spell.initialCount);
countPicker.disabled = false;
countPicker.addEventListener("change", syncRollRows);
syncRollRows();

for (let bonus = 1; bonus <= 40; bonus++) {
  bonusPicker.add(new Option(String(bonus), String(bonus)));
}

function renderAttackRolls() {
  const bonus = Number(bonusPicker.value);
  for (const entry of spellRows) {
    if (!entry.attackRoll) continue;
    const { selected, dice } = entry.attackRoll;
    const detail = bonus || dice.length > 1 ? " (" + dice.join(", ") + ")" : "";
    showNaturalRoll(entry.attack.output, selected, (selected + bonus) + detail);
  }
}

if (typeof rollDie === "function") {
  spellStatus.hidden = true;
  bonusPicker.disabled = false;
  attackButton.disabled = false;
} else {
  spellStatus.textContent = "Could not load the dice roller. Open index.html from the full package, or reload the page.";
}
bonusPicker.addEventListener("change", renderAttackRolls);

attackButton.addEventListener("click", () => {
  for (const entry of spellRows) {
    let mode = "normal";
    if (entry.advantage.checked) mode = "advantage";
    if (entry.disadvantage.checked) mode = "disadvantage";
    entry.attackRoll = rollSpellAttack(mode);
    const natural20 = entry.attackRoll.selected === 20;
    entry.crit.disabled = natural20;
    entry.crit.checked = natural20 || entry.manualCrit;
    entry.crit.title = natural20 ? "A natural 20 is critical when marked for damage." : "";
  }
  renderAttackRolls();
});

damageButton.addEventListener("click", () => {
  for (const entry of spellRows) {
    if (!entry.rollDamage.checked) continue;
    const critical = entry.attackRoll?.selected === 20 || entry.crit.checked;
    const dice = spell.damageDice * (critical ? 2 : 1);
    entry.damageValue = Array.from({ length: dice }, () => rollDie(10))
      .reduce((total, roll) => total + roll, 0);
    entry.damage.output.textContent = entry.damageValue + " (" + dice + "d10)";
  }
  updateTotal();
});
