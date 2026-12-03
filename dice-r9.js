function rollDie(sides) {
  const number = new Uint32Array(1);
  // Reject the tail so each remainder has exactly the same number of inputs.
  const limit = Math.floor(2 ** 32 / sides) * sides;
  do {
    crypto.getRandomValues(number);
  } while (number[0] >= limit);
  return number[0] % sides + 1;
}

function rollSpellAttack(mode) {
  const dice = [rollDie(20)];
  if (mode !== "normal") dice.push(rollDie(20));
  const selected = mode === "disadvantage" ? Math.min(...dice) : Math.max(...dice);
  return { selected, dice };
}

function showNaturalRoll(output, selected, text) {
  if (selected === 1 || selected === 20) {
    output.dataset.naturalRoll = String(selected);
    output.textContent = text + " · Natural " + selected;
  } else {
    delete output.dataset.naturalRoll;
    output.textContent = text;
  }
}
