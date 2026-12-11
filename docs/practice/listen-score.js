(function () {
  "use strict";

  const MAX_CHARACTERS = 4096;
  const MAX_WORDS = 256;

  function words(text) {
    if (typeof text !== "string") throw new TypeError("Enter text to compare.");
    if (text.length > MAX_CHARACTERS) throw new RangeError("Use 4,096 characters or fewer.");

    const normalized = text.normalize("NFKC").replace(/[\u2018\u2019\u02BC]/g, "'");
    const tokens = normalized.match(/[\p{L}\p{M}\p{N}]+(?:'[\p{L}\p{M}\p{N}]+)*/gu) ?? [];
    if (tokens.length > MAX_WORDS) throw new RangeError("Use 256 words or fewer.");

    return tokens;
  }

  function step(previous, kind) {
    const isMatch = kind === "correct";
    return {
      edits: previous.edits + (isMatch ? 0 : 1),
      kept: previous.kept + (isMatch ? 1 : 0),
      kind
    };
  }

  function prefer(first, second) {
    if (second.edits < first.edits || (second.edits === first.edits && second.kept > first.kept)) {
      return second;
    }
    return first;
  }

  function score(expected, typed) {
    const reference = words(expected);
    const response = words(typed);
    const total = reference.length;
    if (total === 0) throw new RangeError("The practice sentence needs at least one word.");

    const referenceKeys = reference.map(word => word.toLowerCase());
    const responseKeys = response.map(word => word.toLowerCase());
    const alignment = Array.from({ length: total + 1 }, () => []);
    alignment[0][0] = { edits: 0, kept: 0 };
    for (let row = 1; row <= total; row++) {
      alignment[row][0] = step(alignment[row - 1][0], "missing");
    }
    for (let column = 1; column <= response.length; column++) {
      alignment[0][column] = step(alignment[0][column - 1], "extra");
    }

    // Find the minimum edit distance. Keep more exact words when paths have
    // the same cost so a nearby insertion does not hide a correctly heard word.
    for (let row = 1; row <= total; row++) {
      for (let column = 1; column <= response.length; column++) {
        const kind = referenceKeys[row - 1] === responseKeys[column - 1] ? "correct" : "replace";
        const diagonal = step(alignment[row - 1][column - 1], kind);
        const missing = step(alignment[row - 1][column], "missing");
        const extra = step(alignment[row][column - 1], "extra");
        alignment[row][column] = prefer(prefer(diagonal, missing), extra);
      }
    }

    const tokens = [];
    let row = total;
    let column = response.length;
    while (row > 0 || column > 0) {
      const { kind } = alignment[row][column];
      const token = { kind };
      if (kind !== "extra") token.expected = reference[--row];
      if (kind !== "missing") token.actual = response[--column];
      tokens.push(token);
    }

    const { edits, kept } = alignment[total][response.length];
    return {
      tokens: tokens.reverse(),
      correct: kept,
      total,
      percentage: Math.round(100 * Math.max(0, total - edits) / total)
    };
  }

  const api = { score };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.ListenScore = api;
})();
