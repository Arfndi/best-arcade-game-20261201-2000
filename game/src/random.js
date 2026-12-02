// Seeded random numbers for Paper Starfall. A fixed seed always produces the
// same spawn pattern, which keeps screenshot scenes and self-tests repeatable.

export function createSeededRandom(seed) {
  let state = seed | 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(random, low, high) {
  return low + random() * (high - low);
}

export function randomInt(random, low, highInclusive) {
  return low + Math.floor(random() * (highInclusive - low + 1));
}
