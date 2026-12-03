function rollDie(sides) {
  const number = new Uint32Array(1);
  // Reject the tail so each remainder has exactly the same number of inputs.
  const limit = Math.floor(2 ** 32 / sides) * sides;
  do {
    crypto.getRandomValues(number);
  } while (number[0] >= limit);
  return number[0] % sides + 1;
}
