import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { builderEnabled } from "../utils/builderFlag.js";
import { allowAddBuildBody, allowQuoteBody } from "../utils/builderBody.js";
import {
  applyRules,
  canReview,
  configurationLine,
  editableGroups,
  initialSelection,
  normaliseCatalogue,
  quoteRequest,
  restoreSelection,
  selectChoice,
  selectionFingerprint,
  setOption,
  setRoofVariant,
  setWheelbase,
  summaryRows,
  viewLayers,
  visibleQuoteOptions,
} from "../utils/buildCatalogue.js";
import { transferAction } from "../utils/buildTransfer.js";
import { createCartController, validateCartPayload } from "../utils/cartClient.js";

const catalogue = normaliseCatalogue({
  success: true,
  vehicles: [{
    slug: "sprinter-2006-2018",
    name: "Mercedes Sprinter",
    make: "Mercedes",
    model: "Sprinter",
    year_from: 2006,
    year_to: 2018,
    wheelbases: [{ code: "mwb", label: "MWB" }, { code: "lwb", label: "LWB" }],
    roof_variants: [],
    choices: [
      choice("retro-roof-rack", "Retro Roof Rack", "roof", "roof-retro", "1200.00", ["mwb", "lwb"]),
      choice("trailblazer-roof-rack", "Trailblazer Roof Rack", "roof", "roof-trail", "1650.00", ["mwb", "lwb"]),
      choice("wheel-carrier-ladder", "Wheel Carrier and Ladder", "left_rear_door", "wheel-carrier-ladder", "720.00", ["mwb", "lwb"]),
      choice("storage-box", "Storage Box with Frame", "right_rear_door", "storage-box", "560.00", ["lwb"]),
      choice("side-steps", "Side Steps", "steps", "steps", "290.00", ["mwb", "lwb"]),
      {
        ...choice("side-ladder", "Side Ladder", "side_ladder", "side-ladder", "310.00", ["mwb", "lwb"]),
        prerequisites: [
          { group: "rack", choice_slugs: ["retro-roof-rack", "trailblazer-roof-rack"] },
          { group: "steps", choice_slugs: ["side-steps"] },
        ],
        option_groups: [{
          name: "Finish",
          required: true,
          options: [
            { id: 4, name: "Black", price_adjustment: "0.00", is_default: false },
            { id: 5, name: "Silver", price_adjustment: "20.00", is_default: false },
          ],
        }],
      },
    ],
  }],
}).catalogue;

function choice(slug, name, area, illustration, price, wheelbases) {
  return {
    slug,
    name,
    mounting_area: area,
    illustration_key: illustration,
    product_slug: `local-${slug}`,
    base_price: price,
    wheelbases,
    roof_variants: [],
    option_groups: [{
      name: "Specification",
      required: true,
      options: [{ id: 1, name: "Standard", price_adjustment: "0.00", is_default: true }],
    }],
    prerequisites: [],
  };
}

function withRackAndSteps(state = initialSelection(catalogue)) {
  let next = selectChoice(catalogue, state, "roof", "trailblazer-roof-rack").state;
  next = selectChoice(catalogue, next, "steps", "side-steps").state;
  return next;
}

test("the string false does not enable the builder", () => {
  assert.equal(builderEnabled("false"), false);
  assert.equal(builderEnabled("FALSE"), false);
  assert.equal(builderEnabled("no"), false);
  assert.equal(builderEnabled(""), false);
  assert.equal(builderEnabled(false), false);
  assert.equal(builderEnabled(undefined), false);
  assert.equal(builderEnabled("true"), true);
  assert.equal(builderEnabled(" true "), true);
  assert.equal(builderEnabled(true), true);
});

test("a side ladder stays off until both prerequisite groups are selected", () => {
  const empty = initialSelection(catalogue);
  assert.equal(selectChoice(catalogue, empty, "side_ladder", "side-ladder").state.choices.side_ladder, undefined);
  const rackOnly = selectChoice(catalogue, empty, "roof", "retro-roof-rack").state;
  assert.equal(selectChoice(catalogue, rackOnly, "side_ladder", "side-ladder").state.choices.side_ladder, undefined);
  const ready = withRackAndSteps();
  assert.equal(ready.choices.side_ladder, undefined);
  const fitted = selectChoice(catalogue, ready, "side_ladder", "side-ladder");
  assert.equal(fitted.state.choices.side_ladder, "side-ladder");
  assert.deepEqual(fitted.state.options["side-ladder"], []);
  assert.equal(canReview(catalogue, fitted.state), false);
  const chosen = setOption(catalogue, fitted.state, "side-ladder", 5);
  assert.deepEqual(chosen.state.options["side-ladder"], [5]);
  assert.equal(canReview(catalogue, chosen.state), true);
});

test("removing either prerequisite removes the side ladder and a roof swap keeps it", () => {
  let fitted = selectChoice(catalogue, withRackAndSteps(), "side_ladder", "side-ladder").state;
  fitted = setOption(catalogue, fitted, "side-ladder", 4).state;
  const withoutSteps = selectChoice(catalogue, fitted, "steps", "");
  assert.equal(withoutSteps.state.choices.side_ladder, undefined);
  assert.match(withoutSteps.notices.join(" "), /Side Ladder was removed/);
  assert.equal(withoutSteps.state.choices.roof, "trailblazer-roof-rack");

  const swapped = selectChoice(catalogue, fitted, "roof", "retro-roof-rack");
  assert.equal(swapped.state.choices.roof, "retro-roof-rack");
  assert.equal(swapped.state.choices.side_ladder, "side-ladder");
  assert.equal(swapped.notices.length, 0);
});

test("the combo is one choice and draws both accepted overlays on the left mount", () => {
  const state = selectChoice(catalogue, initialSelection(catalogue), "left_rear_door", "wheel-carrier-ladder").state;
  assert.equal(summaryRows(catalogue, state).length, 1);
  assert.equal(summaryRows(catalogue, state)[0].basePrice, "720.00");
  const layers = viewLayers(catalogue, state);
  assert.deepEqual(layers.map((layer) => layer.layer), ["spare-wheel", "rear-ladder"]);
  assert.equal(layers.every((layer) => layer.mount === "left"), true);
  assert.equal(layers[0].illustrationKey, "wheel-carrier-ladder");
});

test("wheelbase availability comes from the catalogue record", () => {
  let state = setWheelbase(catalogue, initialSelection(catalogue), "lwb").state;
  state = selectChoice(catalogue, state, "right_rear_door", "storage-box").state;
  state = selectChoice(catalogue, state, "roof", "retro-roof-rack").state;
  const changed = setWheelbase(catalogue, state, "mwb");
  assert.equal(changed.state.wheelbase, "mwb");
  assert.equal(changed.state.choices.right_rear_door, undefined);
  assert.equal(changed.state.choices.roof, "retro-roof-rack");
  assert.match(changed.notices.join(" "), /Storage Box with Frame was removed/);
  assert.equal(selectChoice(catalogue, changed.state, "right_rear_door", "storage-box").state.choices.right_rear_door, undefined);
});

test("an empty build cannot be quoted and a quote carries no price field", () => {
  assert.equal(canReview(catalogue, initialSelection(catalogue)), false);
  assert.equal(quoteRequest(catalogue, initialSelection(catalogue)), null);
  const state = selectChoice(catalogue, initialSelection(catalogue), "roof", "retro-roof-rack").state;
  const body = quoteRequest(catalogue, state);
  assert.equal(body.lines.length, 1);
  assert.deepEqual(body.lines[0].option_ids, [1]);
  assert.equal(Object.hasOwn(body, "full_total"), false);
  assert.equal(allowQuoteBody({ ...body, full_total: "1.00" }).ok, false);
  const fingerprint = selectionFingerprint(catalogue, state);
  const changed = selectChoice(catalogue, state, "steps", "side-steps").state;
  assert.notEqual(selectionFingerprint(catalogue, changed), fingerprint);
});

test("a fixture draft is cleared and cannot become a catalogue id", () => {
  const restored = restoreSelection(JSON.stringify({
    schema: 1,
    build: {
      vehicleId: "pvb-sprinter-2006",
      wheelbase: "lwb",
      roof: "pvb-roof-retro",
      choices: { roof: "pvb-roof-retro" },
    },
  }), catalogue);
  assert.equal(restored.state.choices.roof, undefined);
  assert.match(restored.notices[0], /cleared/);
  assert.equal(JSON.stringify(restored).includes("pvb-"), false);

  const stale = restoreSelection(JSON.stringify({
    schema: 2,
    build: {
      schema: 2,
      vehicleSlug: "sprinter-2006-2018",
      wheelbase: "lwb",
      roofVariant: null,
      choices: { roof: "pvb-roof-retro", steps: "side-steps" },
      options: {},
    },
  }), catalogue);
  assert.equal(stale.state.choices.roof, undefined);
  assert.equal(stale.state.choices.steps, "side-steps");
  assert.match(stale.notices.join(" "), /current catalogue/);
});

test("the same completed transfer is not sent again and an uncertain one keeps its key", () => {
  const token = "ab".repeat(32);
  assert.equal(transferAction({ pending: null, addedTokens: [token], token }).type, "added");
  const pending = { key: "transfer-key-1", body: { vehicle_slug: "sprinter-2006-2018" }, token };
  const retry = transferAction({ pending, addedTokens: [], token: "cd".repeat(32) });
  assert.equal(retry.type, "retry");
  assert.equal(retry.key, "transfer-key-1");
  assert.equal(retry.body, pending.body);
  assert.equal(transferAction({ pending: null, addedTokens: [], token: "" }).type, "review");
});

test("a builder vehicle is kept and a malformed one rejects the basket", () => {
  const cart = {
    id: "11111111-1111-1111-1111-111111111111",
    items: [],
    item_count: 0,
    total: "0.00",
    builder: {
      vehicle_slug: "sprinter-2006-2018",
      vehicle_name: "Mercedes Sprinter",
      make: "Mercedes",
      model: "Sprinter",
      year_from: 2006,
      year_to: 2018,
      wheelbase: "lwb",
      wheelbase_label: "LWB",
      roof_variant: null,
    },
  };
  assert.equal(validateCartPayload(cart).builder.wheelbase_label, "LWB");
  assert.equal(validateCartPayload({ ...cart, builder: null }).builder, null);
  assert.equal(validateCartPayload({ ...cart, builder: { make: "Ford" } }), null);
});

test("the add-build body is the reviewed selection and nothing else", () => {
  const state = selectChoice(catalogue, initialSelection(catalogue), "roof", "retro-roof-rack").state;
  const token = "cd".repeat(32);
  const allowed = allowAddBuildBody({ ...quoteRequest(catalogue, state), build_review_token: token });
  assert.equal(allowed.ok, true);
  assert.equal(allowed.body.build_review_token, token);
  assert.equal(allowAddBuildBody({ ...allowed.body, full_total: "1200.00" }).ok, false);
  assert.equal(allowAddBuildBody({ ...quoteRequest(catalogue, state) }).code, "BUILD_REVIEW_REQUIRED");
});

const shared = normaliseCatalogue({
  success: true,
  vehicles: [{
    slug: "sprinter-shared",
    name: "Mercedes Sprinter",
    make: "Mercedes",
    model: "Sprinter",
    year_from: 2006,
    year_to: 2018,
    wheelbases: [{ code: "mwb", label: "MWB" }, { code: "lwb", label: "LWB" }],
    roof_variants: [{ slug: "low", label: "Low roof" }, { slug: "medium", label: "Medium roof" }],
    choices: [
      boundChoice("shared-rack", "Shared Rack", "roof", "roof-retro", "100.00", [21, 22, 23, 24, 25], [26, 27]),
      boundChoice("shared-steps", "Shared Steps", "steps", "steps", "50.00", [31, 32, 33, 34, 35], []),
      {
        slug: "named-vehicle",
        name: "Named Vehicle Group",
        mounting_area: "right_rear_door",
        illustration_key: "cargo-panel",
        product_slug: "named-vehicle",
        base_price: "80.00",
        wheelbases: ["mwb", "lwb"],
        roof_variants: [],
        prerequisites: [],
        option_groups: [{
          name: "Vehicle",
          required: true,
          resolved_by: null,
          options: [
            { id: 41, name: "Current", price_adjustment: "0.00", is_default: false },
            { id: 42, name: "Earlier", price_adjustment: "5.00", is_default: false },
          ],
        }],
      },
    ],
  }],
}).catalogue;

function boundChoice(slug, name, area, illustration, price, boundIds, extraIds) {
  const [vehicleId, mwbId, lwbId, lowId, mediumId] = boundIds;
  const groups = [
    boundGroup("Vehicle", "vehicle", [{ id: vehicleId, name: "Sprinter", price_adjustment: "0.00" }]),
    boundGroup("Wheelbase", "wheelbase", [
      { id: mwbId, name: "MWB", price_adjustment: "0.00" },
      { id: lwbId, name: "LWB", price_adjustment: slug === "shared-rack" ? "40.00" : "0.00" },
    ]),
    boundGroup("Roof Height", "roof", [
      { id: lowId, name: "Low roof", price_adjustment: "0.00", is_default: true },
      { id: mediumId, name: "Medium roof", price_adjustment: slug === "shared-rack" ? "15.00" : "0.00" },
    ]),
  ];
  if (extraIds.length) {
    groups.push({
      name: "Lights",
      required: true,
      resolved_by: null,
      options: [
        { id: extraIds[0], name: "Spot", price_adjustment: "10.00", is_default: false },
        { id: extraIds[1], name: "None", price_adjustment: "0.00", is_default: false },
      ],
    });
  }
  return {
    slug,
    name,
    mounting_area: area,
    illustration_key: illustration,
    product_slug: slug,
    base_price: price,
    wheelbases: ["mwb", "lwb"],
    roof_variants: [],
    prerequisites: [],
    option_groups: groups,
  };
}

function boundGroup(name, resolvedBy, options) {
  return {
    name,
    required: true,
    resolved_by: resolvedBy,
    options: options.map((option) => ({ is_default: false, ...option })),
  };
}

test("builder-managed groups are chosen once and extras stay on the product", () => {
  const rack = shared.vehicles[0].choices.find((choice) => choice.slug === "shared-rack");
  assert.deepEqual(editableGroups(rack).map((group) => group.name), ["Lights"]);
  assert.deepEqual(editableGroups(shared.vehicles[0].choices.find((choice) => choice.slug === "named-vehicle")).map((group) => group.name), ["Vehicle"]);
  let state = setWheelbase(shared, initialSelection(shared), "lwb").state;
  assert.equal(canReview(shared, state), false);
  state = setRoofVariant(shared, state, "medium").state;
  state = selectChoice(shared, state, "roof", "shared-rack").state;
  state = selectChoice(shared, state, "steps", "shared-steps").state;
  assert.equal(canReview(shared, state), false);
  assert.equal(configurationLine(shared.vehicles[0], state, rack), "For your selected Mercedes Sprinter · LWB · Medium roof");
  const blocked = setOption(shared, state, "shared-rack", 23);
  assert.deepEqual(blocked.state.options["shared-rack"], []);
  state = setOption(shared, state, "shared-rack", 26).state;
  assert.deepEqual(state.options["shared-rack"], [26]);
  const body = quoteRequest(shared, state);
  assert.equal(body.roof_variant, "medium");
  assert.equal(body.wheelbase, "lwb");
  assert.deepEqual(body.lines.map((line) => [line.choice_slug, line.option_ids]), [
    ["shared-rack", [26]],
    ["shared-steps", []],
  ]);
  state.options["shared-rack"] = [23, 26];
  assert.deepEqual(quoteRequest(shared, state).lines[0].option_ids, [26]);
  const changed = setWheelbase(shared, state, "mwb");
  assert.equal(changed.state.wheelbase, "mwb");
  assert.deepEqual(changed.state.options["shared-rack"], [26]);
  assert.match(changed.notices.join(" "), /Shared Rack: LWB is not kept\. Wheelbase follows your selected van/);
  assert.notEqual(selectionFingerprint(shared, changed.state), selectionFingerprint(shared, { ...state, wheelbase: "lwb" }));

  const restored = restoreSelection(JSON.stringify({
    schema: 2,
    build: {
      schema: 2,
      vehicleSlug: "sprinter-shared",
      wheelbase: "lwb",
      roofVariant: "medium",
      choices: { roof: "shared-rack" },
      options: { "shared-rack": [23, 26, 99] },
    },
  }), shared);
  assert.deepEqual(restored.state.options["shared-rack"], [26]);
  assert.match(restored.notices.join(" "), /not available for this van/);
  assert.match(restored.notices.join(" "), /follows your selected van/);

  const quoted = visibleQuoteOptions(catalogue.vehicles[0].choices[0], [
    { group: "Specification", name: "Standard", priceAdjustment: "0.00", source: "customer" },
    { group: "Wheelbase", name: "LWB", priceAdjustment: "40.00", source: "wheelbase" },
    { group: "Lights", name: "Spot", priceAdjustment: "10.00", source: "customer" },
  ]);
  assert.deepEqual(quoted.map((option) => option.name), ["LWB", "Spot"]);
});

test("the page uses the shared layout, catalogue and one basket transfer", () => {
  const page = readFileSync(new URL("../pages/build.vue", import.meta.url), "utf8");
  const layout = readFileSync(new URL("../layouts/default.vue", import.meta.url), "utf8");
  const checkout = readFileSync(new URL("../pages/checkout.vue", import.meta.url), "utf8");
  assert.match(page, /Roof height/);
  assert.match(page, /configurationLine/);
  assert.match(page, /editableGroups/);
  assert.equal(page.includes("group.name.includes"), false);
  const productPage = readFileSync(new URL("../pages/product/[slug].vue", import.meta.url), "utf8");
  assert.match(productPage, /:option-groups="optionGroups"/);
  assert.equal(productPage.includes("resolved_by"), false);
  assert.match(page, /builderEnabled/);
  assert.match(page, /statusCode:\s*404/);
  assert.match(page, /Illustrative configuration - not to scale/);
  assert.match(page, /does not show the wheelbase difference/);
  assert.match(page, /Add build to basket/);
  assert.match(page, /Retry the same basket transfer/);
  assert.match(page, /View basket/);
  assert.match(page, /sticky top-20/);
  assert.match(page, /layout:\s*"default"/);
  assert.equal(page.includes("import.meta.dev"), false);
  assert.equal(page.includes("example products"), false);
  assert.equal(page.includes("pvb-"), false);
  assert.equal(page.includes("<Navbar"), false);
  assert.equal(page.includes("<Footer"), false);
  assert.equal((layout.match(/<Navbar/g) || []).length, 1);
  assert.equal((layout.match(/<Footer/g) || []).length, 1);
  assert.equal((layout.match(/<main/g) || []).length, 1);
  assert.match(checkout, /vehicle_make: builder.value.make/);
  assert.equal(checkout.includes("optionGroups"), false);
  const checked = applyRules(catalogue, initialSelection(catalogue));
  assert.equal(checked.state.vehicleSlug, "sprinter-2006-2018");
});

const CART_ID = "11111111-1111-1111-1111-111111111111";

function cartController(handler, state = { cart: { id: CART_ID, items: [], item_count: 0, total: "0.00" }, access: "ready", pending: false }) {
  return {
    state,
    controller: createCartController({
      state,
      fetch: handler,
      locksAvailable: () => true,
      lock: (task) => task(),
      legacyPresent: () => false,
    }),
  };
}

test("add-build sends one write and a conflict leaves the basket", async () => {
  const posts = [];
  const { state, controller } = cartController(async (path, options) => {
    if (path === "/api/cart/csrf") return { status: 200, _data: { csrf_token: "csrf-token" } };
    if (path === "/api/cart/add-build") {
      posts.push(options.headers["idempotency-key"]);
      return {
        status: 409,
        _data: {
          success: false,
          code: "BUILD_VEHICLE_CONFLICT",
          error: "This basket is already for a different vehicle. Remove the builder items before adding this one.",
        },
      };
    }
    throw new Error(`unexpected ${path}`);
  });
  const before = state.cart;
  await assert.rejects(
    () => controller.addBuildToBasket({ vehicle_slug: "sprinter-2006-2018" }, "same-key-1"),
    (error) => error.customerMessage.includes("different vehicle"),
  );
  assert.deepEqual(posts, ["same-key-1"]);
  assert.equal(state.access, "ready");
  assert.equal(state.cart, before);
});

test("an uncertain add-build is not retried automatically", async () => {
  const posts = [];
  const { controller } = cartController(async (path, options) => {
    if (path === "/api/cart/csrf") return { status: 200, _data: { csrf_token: "csrf-token" } };
    if (path === "/api/cart/add-build") {
      posts.push(options.headers["idempotency-key"]);
      return { status: 503, _data: { success: false, code: "CART_SERVICE_UNAVAILABLE" } };
    }
    throw new Error(`unexpected ${path}`);
  });
  await assert.rejects(() => controller.addBuildToBasket({ vehicle_slug: "sprinter-2006-2018" }, "same-key-2"));
  assert.deepEqual(posts, ["same-key-2"]);
});

