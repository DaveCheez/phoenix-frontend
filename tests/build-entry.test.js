import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { builderEnabled } from "../utils/builderFlag.js";

const home = readFileSync(new URL("../pages/index.vue", import.meta.url), "utf8");
const entry = readFileSync(new URL("../components/home/BuildPlannerEntry.vue", import.meta.url), "utf8");
const build = readFileSync(new URL("../pages/build.vue", import.meta.url), "utf8");

test("the homepage card follows the builder feature flag", () => {
  const heroEnd = home.indexOf("</section>");
  const card = home.indexOf("<BuildPlannerEntry");
  const products = home.indexOf('id="products"');
  assert.ok(heroEnd > 0 && card > heroEnd && products > card);
  assert.match(home, /builderEnabled\(config\.public\.builderEnabled\)/);
  assert.match(home, /<BuildPlannerEntry v-if="builderEntryAvailable" \/>/);
  assert.match(entry, /builderEnabled\(useRuntimeConfig\(\)\.public\.builderEnabled\)/);
  assert.match(build, /builderEnabled\(config\.public\.builderEnabled\)/);
  assert.match(build, /statusCode:\s*404/);
  assert.equal(builderEnabled("false"), false);
  assert.equal(home.includes("import.meta.dev"), false);
  assert.equal(entry.includes("import.meta.dev"), false);
  assert.equal(build.includes("import.meta.dev"), false);
});

test("the homepage card is one read-only link to the planner", () => {
  assert.match(entry, /<h2 id="plan-build-heading"[^>]*>Plan your van build<\/h2>/);
  assert.match(entry, /Explore roof racks, ladders and exterior accessories\. See your setup take shape from the side and rear\./);
  assert.match(entry, /<NuxtLink[\s\S]*to="\/build"[\s\S]*>\s*Plan your build/);
  assert.match(entry, /heroicons:arrow-right/);
  assert.match(entry, /aria-hidden="true"/);
  assert.match(entry, /sprinter-side-reference\.png/);
  assert.match(entry, /sprinter-rear-reference\.png/);
  assert.equal((entry.match(/<NuxtLink/g) || []).length, 1);
  assert.equal((entry.match(/<a[\s>]/g) || []).length, 0);
  assert.equal((entry.match(/<h1[\s>]/g) || []).length, 0);
  assert.equal(entry.includes("£"), false);
  assert.equal(entry.includes("useBuildPlanner"), false);
  assert.equal(entry.includes("useCart"), false);
  assert.equal(entry.includes("/api/"), false);
  assert.equal(entry.includes("EXAMPLE_NOTICE"), false);
  assert.match(entry, /focus-visible:outline/);
});
