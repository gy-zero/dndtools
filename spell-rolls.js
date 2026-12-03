const spellSettings = {
  "steel-wind-strike": { label: "Target", max: 5, initialCount: 5, damageDice: 6 },
  "spellfire-flare": { label: "Blast", max: 9, initialCount: 1, damageDice: 2 },
};

const spell = spellSettings[document.querySelector("[data-spell]").dataset.spell];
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
  const entry = { attack, damage, advantage, disadvantage, rollDamage, crit, includeTotal, damageValue: 0 };

  rollDamage.addEventListener("change", () => {
    if (!rollDamage.checked) {
      entry.damageValue = 0;
      damage.output.textContent = "—";
      updateTotal();
    }
    updateDamageButton();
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
  damageButton.disabled = !spellRows.some(entry => entry.rollDamage.checked);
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

attackButton.disabled = false;
attackButton.addEventListener("click", () => {
  for (const entry of spellRows) {
    const first = rollDie(20);
    let result = first;
    let detail = "";
    if (entry.advantage.checked || entry.disadvantage.checked) {
      const second = rollDie(20);
      result = entry.advantage.checked ? Math.max(first, second) : Math.min(first, second);
      detail = " (" + first + ", " + second + ")";
    }
    entry.attack.output.textContent = result + detail;
  }
});

damageButton.addEventListener("click", () => {
  for (const entry of spellRows) {
    if (!entry.rollDamage.checked) continue;
    const dice = entry.crit.checked ? spell.damageDice * 2 : spell.damageDice;
    entry.damageValue = Array.from({ length: dice }, () => rollDie(10))
      .reduce((total, roll) => total + roll, 0);
    entry.damage.output.textContent = entry.damageValue + " (" + dice + "d10)";
  }
  updateTotal();
});
