"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { score } = require("./listen-score");

test("ignores case and punctuation, with normalized contractions", () => {
  assert.deepEqual(score("We\u2019ll meet at noon.", "WE'LL, meet at NOON!"), {
    tokens: [
      { kind: "correct", expected: "We'll", actual: "WE'LL" },
      { kind: "correct", expected: "meet", actual: "meet" },
      { kind: "correct", expected: "at", actual: "at" },
      { kind: "correct", expected: "noon", actual: "NOON" }
    ],
    correct: 4,
    total: 4,
    percentage: 100
  });
});

test("distinguishes missing, extra, and replaced words", () => {
  assert.deepEqual(score("Please send the report today.", "Please send this report today soon").tokens, [
    { kind: "correct", expected: "Please", actual: "Please" },
    { kind: "correct", expected: "send", actual: "send" },
    { kind: "replace", expected: "the", actual: "this" },
    { kind: "correct", expected: "report", actual: "report" },
    { kind: "correct", expected: "today", actual: "today" },
    { kind: "extra", actual: "soon" }
  ]);
  assert.deepEqual(score("I can help.", "I help").tokens[1], { kind: "missing", expected: "can" });
});

test("an inserted word lowers the score without misaligning later matches", () => {
  const result = score("Let me know tomorrow.", "let just me know tomorrow");
  assert.equal(result.percentage, 75);
  assert.equal(result.correct, 4);
  assert.deepEqual(result.tokens[1], { kind: "extra", actual: "just" });
});

test("keeps an exact word on tied paths and accepts a blank response", () => {
  assert.equal(score("see you", "you see").correct, 1);
  assert.deepEqual(score("Good morning.", ""), {
    tokens: [{ kind: "missing", expected: "Good" }, { kind: "missing", expected: "morning" }],
    correct: 0,
    total: 2,
    percentage: 0
  });
});

test("guards overly long input and an empty reference", () => {
  assert.throws(() => score("Hello.", "x".repeat(4097)), /4,096 characters/);
  assert.throws(() => score("Hello.", "word ".repeat(257)), /256 words/);
  assert.throws(() => score("…", "words"), /at least one word/);
  assert.equal(score("Hello.", "extra more words entirely").percentage, 0);
});
