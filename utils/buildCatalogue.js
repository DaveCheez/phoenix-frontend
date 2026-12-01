/**
 * Adapt the published builder catalogue to the existing drawings.
 * Illustration keys are explicit. Product names are not parsed.
 * Fixture ids are never treated as catalogue ids.
 */

import { allowAddBuildBody, allowQuoteBody } from "./builderBody.js";

export const BUILD_SCHEMA = 2;
export const BUILD_STORAGE_KEY = "phoenix_builder_prototype_v1";

export const AREA_ORDER = [
  "roof",
  "left_rear_door",
  "right_rear_door",
  "steps",
  "side_ladder",
];

export const AREA_LABELS = {
  roof: "Roof",
  left_rear_door: "Left door - viewed from behind",
  right_rear_door: "Right door - viewed from behind",
  steps: "Side steps",
  side_ladder: "Side ladder",
};

const OVERLAYS = {
  "roof-retro": ["roof-retro"],
  "roof-trail": ["roof-trail"],
  "spare-wheel": ["spare-wheel"],
  "wheel-carrier-ladder": ["spare-wheel", "rear-ladder"],
  "storage-box": ["storage-box", "storage-frame"],
  "cargo-panel": ["cargo-panel"],
  "rear-ladder": ["rear-ladder"],
  steps: ["steps"],
  "side-ladder": ["side-ladder"],
};

const MOUNTS = {
  roof: null,
  left_rear_door: "left",
  right_rear_door: "right",
  steps: null,
  side_ladder: null,
};

const MANAGED_DIMENSIONS = new Set(["vehicle", "wheelbase", "roof"]);

export function isManagedGroup(group) {
  return MANAGED_DIMENSIONS.has(group?.resolvedBy);
}

export function customerGroups(choice) {
  return (choice?.optionGroups || []).filter((group) => !isManagedGroup(group));
}

export function editableGroups(choice) {
  return customerGroups(choice).filter((group) => group.options.length > 1);
}

export function configurationLine(vehicle, state, choice) {
  if (!choice?.optionGroups?.some((group) => isManagedGroup(group))) return "";
  const wheelbase = vehicle?.wheelbases?.find((entry) => entry.code === state?.wheelbase);
  const parts = [vehicle?.name, wheelbase?.label].filter(Boolean);
  const roof = vehicle?.roofVariants?.find((entry) => entry.slug === state?.roofVariant);
  if (roof?.label) parts.push(roof.label);
  return parts.length ? `For your selected ${parts.join(" · ")}` : "";
}

const MONEY = /^[0-9]+\.[0-9]{2}$/;
const TOKEN = /^[0-9a-f]{64}$/;
const KEY = /^[A-Za-z0-9_-]{8,80}$/;

function text(value, max) {
  return typeof value === "string" && value.trim() && value.length <= max ? value : "";
}

function money(value) {
  return typeof value === "string" && MONEY.test(value) ? value : "";
}

function year(value) {
  return Number.isInteger(value) && value >= 1900 && value <= 2100 ? value : null;
}

export function formatMoney(value) {
  if (!money(value)) return "";
  const [pounds, pence] = value.split(".");
  return `£${pounds.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${pence}`;
}

export function normaliseCatalogue(payload) {
  if (!payload || payload.success !== true || !Array.isArray(payload.vehicles)) {
    return { ok: false };
  }
  const vehicles = payload.vehicles.map(normaliseVehicle).filter(Boolean);
  return { ok: true, catalogue: { vehicles } };
}

function normaliseVehicle(value) {
  if (!value || typeof value !== "object") return null;
  const slug = text(value.slug, 80);
  const name = text(value.name, 120);
  const make = text(value.make, 100);
  const model = text(value.model, 100);
  const yearFrom = year(value.year_from);
  const yearTo = year(value.year_to);
  if (!slug || !name || !make || !model || yearFrom == null || yearTo == null || yearFrom > yearTo) {
    return null;
  }
  const wheelbases = Array.isArray(value.wheelbases)
    ? value.wheelbases.map((entry) => ({
      code: text(entry?.code, 20),
      label: text(entry?.label, 50),
    })).filter((entry) => entry.code && entry.label)
    : [];
  const roofVariants = Array.isArray(value.roof_variants)
    ? value.roof_variants.map((entry) => ({
      slug: text(entry?.slug, 80),
      label: text(entry?.label, 80),
    })).filter((entry) => entry.slug && entry.label)
    : [];
  const choices = Array.isArray(value.choices)
    ? value.choices.map(normaliseChoice).filter(Boolean)
    : [];
  if (!wheelbases.length) return null;
  return {
    slug,
    name,
    make,
    model,
    yearFrom,
    yearTo,
    wheelbases,
    roofVariants,
    choices,
  };
}

function normaliseChoice(value) {
  if (!value || typeof value !== "object") return null;
  const slug = text(value.slug, 80);
  const name = text(value.name, 160);
  const area = text(value.mounting_area, 32);
  const illustrationKey = text(value.illustration_key, 80);
  const productSlug = text(value.product_slug, 80);
  const basePrice = money(value.base_price);
  if (!slug || !name || !area || !illustrationKey || !productSlug || !basePrice) return null;
  const wheelbases = Array.isArray(value.wheelbases)
    ? value.wheelbases.filter((code) => text(code, 20))
    : [];
  const roofVariants = Array.isArray(value.roof_variants)
    ? value.roof_variants.filter((code) => text(code, 80))
    : [];
  const optionGroups = Array.isArray(value.option_groups)
    ? value.option_groups.map(normaliseGroup).filter(Boolean)
    : [];
  const prerequisites = Array.isArray(value.prerequisites)
    ? value.prerequisites.map((group) => ({
      group: text(group?.group, 40),
      choiceSlugs: Array.isArray(group?.choice_slugs)
        ? group.choice_slugs.filter((slugValue) => text(slugValue, 80))
        : [],
    })).filter((group) => group.group && group.choiceSlugs.length)
    : [];
  return {
    slug,
    name,
    area,
    illustrationKey,
    productSlug,
    basePrice,
    wheelbases,
    roofVariants,
    optionGroups,
    prerequisites,
  };
}

function normaliseGroup(value) {
  if (!value || typeof value !== "object") return null;
  const name = text(value.name, 120);
  if (!name || typeof value.required !== "boolean") return null;
  const resolvedBy = MANAGED_DIMENSIONS.has(value.resolved_by) ? value.resolved_by : null;
  const options = Array.isArray(value.options)
    ? value.options.map((option) => {
      const id = option?.id;
      const optionName = text(option?.name, 120);
      const priceAdjustment = money(option?.price_adjustment);
      if (!Number.isInteger(id) || id <= 0 || !optionName || !priceAdjustment) return null;
      return {
        id,
        name: optionName,
        priceAdjustment,
        isDefault: option.is_default === true,
      };
    }).filter(Boolean)
    : [];
  if (!options.length) return null;
  return { name, required: value.required, resolvedBy, options };
}

export function blankSelection() {
  return {
    schema: BUILD_SCHEMA,
    vehicleSlug: "",
    wheelbase: "",
    roofVariant: null,
    choices: {},
    options: {},
  };
}

export function emptyTransfer() {
  return { pending: null, addedTokens: [] };
}

export function initialSelection(catalogue) {
  const next = blankSelection();
  const vehicle = catalogue?.vehicles?.[0];
  if (!vehicle) return next;
  next.vehicleSlug = vehicle.slug;
  next.wheelbase = vehicle.wheelbases[0]?.code || "";
  return next;
}

export function vehicleBySlug(catalogue, slug) {
  return catalogue?.vehicles?.find((vehicle) => vehicle.slug === slug) || null;
}

export function choiceBySlug(vehicle, slug) {
  return vehicle?.choices?.find((choice) => choice.slug === slug) || null;
}

export function choiceName(catalogue, slug) {
  for (const vehicle of catalogue?.vehicles || []) {
    const choice = choiceBySlug(vehicle, slug);
    if (choice) return choice.name;
  }
  return "";
}

export function areasFor(vehicle) {
  const present = AREA_ORDER.filter((area) => vehicle?.choices?.some((choice) => choice.area === area));
  for (const choice of vehicle?.choices || []) {
    if (!present.includes(choice.area)) present.push(choice.area);
  }
  return present;
}

export function areaLabel(area) {
  return AREA_LABELS[area] || area;
}

function copySelection(state) {
  const options = {};
  for (const [slug, ids] of Object.entries(state?.options || {})) {
    options[slug] = Array.isArray(ids) ? ids.filter((id) => Number.isInteger(id) && id > 0) : [];
  }
  return {
    schema: BUILD_SCHEMA,
    vehicleSlug: typeof state?.vehicleSlug === "string" ? state.vehicleSlug : "",
    wheelbase: typeof state?.wheelbase === "string" ? state.wheelbase : "",
    roofVariant: typeof state?.roofVariant === "string" ? state.roofVariant : null,
    choices: { ...(state?.choices || {}) },
    options,
  };
}

function prerequisitesMet(state, choice) {
  const selected = new Set(Object.values(state.choices || {}));
  return choice.prerequisites.every((group) => group.choiceSlugs.some((slug) => selected.has(slug)));
}

function roofOk(choice, state) {
  if (!choice.roofVariants.length) return true;
  return Boolean(state.roofVariant) && choice.roofVariants.includes(state.roofVariant);
}

function removalReason(catalogue, choice, state) {
  if (!choice.wheelbases.includes(state.wheelbase)) {
    return `${choice.name} was removed. It is not available on this wheelbase.`;
  }
  if (!roofOk(choice, state)) {
    return `${choice.name} was removed. It is not available for this roof.`;
  }
  if (!prerequisitesMet(state, choice)) {
    return `${choice.name} was removed. ${requirementText(catalogue, choice)}`;
  }
  return `${choice.name} was removed. It is not available for this vehicle.`;
}

export function requirementText(catalogue, choice) {
  return requirementTextFor(choice, catalogue);
}

function requirementTextFor(choice, catalogue = null) {
  if (!choice.prerequisites.length) return "";
  const parts = choice.prerequisites.map((group) => {
    const names = group.choiceSlugs.map((slug) => (catalogue ? choiceName(catalogue, slug) : slug)).filter(Boolean);
    return names.join(" or ");
  });
  const verb = choice.prerequisites.length > 1 ? "are" : "is";
  return `It can be added when ${parts.join(" and ")} ${verb} selected. It is not added automatically.`;
}

export function applyRules(catalogue, state) {
  const notices = [];
  const next = copySelection(state);
  const vehicle = vehicleBySlug(catalogue, next.vehicleSlug);
  if (!vehicle) return { state: initialSelection(catalogue), notices };
  if (!vehicle.wheelbases.some((entry) => entry.code === next.wheelbase)) {
    next.wheelbase = vehicle.wheelbases[0].code;
  }
  if (!vehicle.roofVariants.length) next.roofVariant = null;
  else if (!vehicle.roofVariants.some((entry) => entry.slug === next.roofVariant)) next.roofVariant = null;

  let changed = true;
  while (changed) {
    changed = false;
    for (const [area, slug] of Object.entries(next.choices)) {
      const choice = vehicle.choices.find((entry) => entry.slug === slug && entry.area === area);
      const valid = choice && choice.wheelbases.includes(next.wheelbase) && roofOk(choice, next) && prerequisitesMet(next, choice);
      if (valid) continue;
      if (choice) notices.push(removalReason(catalogue, choice, next));
      else notices.push("A saved choice was removed because it is not in the current catalogue.");
      delete next.choices[area];
      if (choice) delete next.options[choice.slug];
      else delete next.options[slug];
      changed = true;
    }
  }
  reconcileOptions(vehicle, next, notices);
  return { state: next, notices };
}

function locateOption(choice, id) {
  for (const group of choice?.optionGroups || []) {
    const option = group.options.find((entry) => entry.id === id);
    if (option) return { group, option };
  }
  return null;
}

function reconcileOptions(vehicle, next, notices) {
  for (const [slug, ids] of Object.entries(next.options)) {
    const choice = choiceBySlug(vehicle, slug);
    if (!choice || !Object.values(next.choices).includes(slug)) {
      delete next.options[slug];
      continue;
    }
    const kept = [];
    const reported = new Set();
    for (const id of ids) {
      const located = locateOption(choice, id);
      if (!located) {
        notices.push(`${choice.name}: a saved option is not available for this van.`);
        continue;
      }
      if (isManagedGroup(located.group)) {
        if (!reported.has(located.group.name)) {
          notices.push(`${choice.name}: ${located.option.name} is not kept. ${located.group.name} follows your selected van.`);
          reported.add(located.group.name);
        }
        continue;
      }
      kept.push(id);
    }
    next.options[slug] = kept;
  }
}

function defaultOptionIds(choice) {
  const ids = [];
  for (const group of customerGroups(choice)) {
    const defaults = group.options.filter((option) => option.isDefault);
    if (group.options.length === 1) ids.push(group.options[0].id);
    else if (defaults.length === 1) ids.push(defaults[0].id);
  }
  return ids;
}

function customerOptionIds(choice, ids) {
  const allowed = new Set(customerGroups(choice).flatMap((group) => group.options.map((option) => option.id)));
  return (ids || []).filter((id) => allowed.has(id));
}

export function selectChoice(catalogue, state, area, slug) {
  const current = applyRules(catalogue, copySelection(state)).state;
  const vehicle = vehicleBySlug(catalogue, current.vehicleSlug);
  if (!vehicle) return { state: current, notices: [] };
  if (!slug) {
    const previous = current.choices[area];
    delete current.choices[area];
    if (previous) delete current.options[previous];
    return applyRules(catalogue, current);
  }
  const choice = vehicle.choices.find((entry) => entry.slug === slug && entry.area === area);
  if (!choice || !choice.wheelbases.includes(current.wheelbase) || !roofOk(choice, current)) {
    return { state: current, notices: [] };
  }
  if (!prerequisitesMet(current, choice)) {
    return { state: current, notices: [requirementText(catalogue, choice)] };
  }
  const previous = current.choices[area];
  if (previous && previous !== slug) delete current.options[previous];
  current.choices[area] = slug;
  current.options[slug] = defaultOptionIds(choice);
  return applyRules(catalogue, current);
}

export function setVehicle(catalogue, state, vehicleSlug) {
  const vehicle = vehicleBySlug(catalogue, vehicleSlug);
  if (!vehicle) return { state: applyRules(catalogue, state).state, notices: [] };
  const next = copySelection(state);
  next.vehicleSlug = vehicle.slug;
  if (!vehicle.wheelbases.some((entry) => entry.code === next.wheelbase)) {
    next.wheelbase = vehicle.wheelbases[0].code;
  }
  return applyRules(catalogue, next);
}

export function setWheelbase(catalogue, state, wheelbase) {
  const vehicle = vehicleBySlug(catalogue, state.vehicleSlug);
  if (!vehicle?.wheelbases.some((entry) => entry.code === wheelbase)) {
    return { state: applyRules(catalogue, state).state, notices: [] };
  }
  const next = copySelection(state);
  next.wheelbase = wheelbase;
  return applyRules(catalogue, next);
}

export function setRoofVariant(catalogue, state, roofVariant) {
  const vehicle = vehicleBySlug(catalogue, state.vehicleSlug);
  if (!vehicle?.roofVariants.some((entry) => entry.slug === roofVariant)) {
    return { state: applyRules(catalogue, state).state, notices: [] };
  }
  const next = copySelection(state);
  next.roofVariant = roofVariant;
  return applyRules(catalogue, next);
}

export function setOption(catalogue, state, choiceSlug, optionId) {
  const current = applyRules(catalogue, state).state;
  const vehicle = vehicleBySlug(catalogue, current.vehicleSlug);
  const choice = choiceBySlug(vehicle, choiceSlug);
  if (!choice || !Object.values(current.choices).includes(choiceSlug)) {
    return { state: current, notices: [] };
  }
  const group = choice.optionGroups.find((entry) => entry.options.some((option) => option.id === optionId));
  if (!group || isManagedGroup(group)) return { state: current, notices: [] };
  const groupIds = new Set(group.options.map((option) => option.id));
  const kept = (current.options[choiceSlug] || []).filter((id) => !groupIds.has(id));
  current.options[choiceSlug] = [...kept, optionId];
  return { state: current, notices: [] };
}

export function selectedChoices(catalogue, state) {
  const vehicle = vehicleBySlug(catalogue, state?.vehicleSlug);
  if (!vehicle) return [];
  return areasFor(vehicle)
    .map((area) => choiceBySlug(vehicle, state.choices?.[area]))
    .filter((choice) => choice && choice.area && state.choices[choice.area] === choice.slug);
}

export function missingRequired(catalogue, state) {
  const missing = [];
  for (const choice of selectedChoices(catalogue, state)) {
    const selected = new Set(state.options?.[choice.slug] || []);
    for (const group of customerGroups(choice)) {
      if (group.required && !group.options.some((option) => selected.has(option.id))) {
        missing.push({ choiceSlug: choice.slug, group: group.name });
      }
    }
  }
  return missing;
}

export function canReview(catalogue, state) {
  const vehicle = vehicleBySlug(catalogue, state?.vehicleSlug);
  if (!vehicle || !vehicle.wheelbases.some((entry) => entry.code === state.wheelbase)) return false;
  if (vehicle.roofVariants.length && !vehicle.roofVariants.some((entry) => entry.slug === state.roofVariant)) return false;
  if (!selectedChoices(catalogue, state).length) return false;
  return missingRequired(catalogue, state).length === 0;
}

export function quoteRequest(catalogue, state) {
  if (!canReview(catalogue, state)) return null;
  const vehicle = vehicleBySlug(catalogue, state.vehicleSlug);
  const body = {
    vehicle_slug: state.vehicleSlug,
    wheelbase: state.wheelbase,
    roof_variant: vehicle.roofVariants.length ? state.roofVariant : null,
    lines: selectedChoices(catalogue, state).map((choice) => ({
      choice_slug: choice.slug,
      option_ids: customerOptionIds(choice, state.options[choice.slug]),
      quantity: 1,
    })),
  };
  const allowed = allowQuoteBody(body);
  return allowed.ok ? allowed.body : null;
}

export function selectionFingerprint(catalogue, state) {
  const body = quoteRequest(catalogue, state);
  return body ? JSON.stringify(body) : "";
}

export function summaryRows(catalogue, state) {
  return selectedChoices(catalogue, state).map((choice) => {
    const selected = new Set(state.options?.[choice.slug] || []);
    const options = customerGroups(choice).flatMap((group) => group.options
      .filter((option) => selected.has(option.id))
      .map((option) => ({
        group: group.name,
        name: option.name,
        priceAdjustment: option.priceAdjustment,
        source: "customer",
      })));
    return {
      slug: choice.slug,
      area: choice.area,
      name: choice.name,
      basePrice: choice.basePrice,
      options,
    };
  });
}

export function viewLayers(catalogue, state) {
  return selectedChoices(catalogue, state).flatMap((choice) => {
    const layers = OVERLAYS[choice.illustrationKey] || [choice.illustrationKey];
    const mount = Object.prototype.hasOwnProperty.call(MOUNTS, choice.area) ? MOUNTS[choice.area] : null;
    return layers.map((layer) => ({
      choiceSlug: choice.slug,
      illustrationKey: choice.illustrationKey,
      layer,
      mount,
    }));
  });
}

export function previewLabel(catalogue, state, view) {
  const names = summaryRows(catalogue, state).map((row) => row.name);
  const fitted = names.length ? names.join(", ") : "no accessories selected";
  return `${view} view, illustrative and not to scale, with ${fitted}.`;
}

export function choiceBlocked(catalogue, state, choice) {
  if (!choice.wheelbases.includes(state.wheelbase)) return "Not available on this wheelbase.";
  if (!roofOk(choice, state)) return "Not available for this roof.";
  if (!prerequisitesMet(state, choice)) return requirementText(catalogue, choice);
  return "";
}

function readTransfer(value) {
  const transfer = emptyTransfer();
  if (!value || typeof value !== "object") return transfer;
  if (Array.isArray(value.addedTokens)) {
    transfer.addedTokens = value.addedTokens.filter((token) => typeof token === "string" && TOKEN.test(token)).slice(0, 20);
  }
  const pending = value.pending;
  if (pending && typeof pending.key === "string" && KEY.test(pending.key) && typeof pending.token === "string" && TOKEN.test(pending.token)) {
    const body = allowAddSafe(pending.body, pending.token);
    if (body) transfer.pending = { key: pending.key, token: pending.token, body };
  }
  return transfer;
}

function allowAddSafe(body, token) {
  const allowed = allowAddBuildBody(body);
  if (!allowed.ok || allowed.body.build_review_token !== token) return null;
  return allowed.body;
}

export function restoreSelection(raw, catalogue) {
  const cleared = "The saved example build was cleared.";
  const empty = {
    state: initialSelection(catalogue),
    notices: [cleared],
    transfer: emptyTransfer(),
  };
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.schema !== BUILD_SCHEMA || !parsed.build || typeof parsed.build !== "object") {
      return empty;
    }
    const incoming = copySelection(parsed.build);
    const checked = applyRules(catalogue, incoming);
    const notices = checked.notices.slice();
    if (notices.length) notices.unshift("The saved build was checked against the current catalogue.");
    return { state: checked.state, notices, transfer: readTransfer(parsed.transfer) };
  } catch {
    return empty;
  }
}

export function serialiseSelection(state, transfer = emptyTransfer()) {
  return JSON.stringify({
    schema: BUILD_SCHEMA,
    build: copySelection(state),
    transfer: {
      pending: transfer.pending,
      addedTokens: (transfer.addedTokens || []).slice(0, 20),
    },
  });
}

export function visibleQuoteOptions(choice, options) {
  return (options || []).filter((option) => {
    if (option?.source === "vehicle" || option?.source === "wheelbase" || option?.source === "roof") return true;
    const group = choice?.optionGroups?.find((entry) => entry.name === option?.group);
    if (group && isManagedGroup(group)) return true;
    return !group || group.options.length > 1;
  });
}

export function normaliseQuote(value, fingerprint) {
  if (!value || value.success !== true || !fingerprint) return null;
  if (typeof value.build_review_token !== "string" || !TOKEN.test(value.build_review_token)) return null;
  if (!money(value.full_total) || value.currency !== "GBP") return null;
  if (!Array.isArray(value.lines) || !value.lines.length) return null;
  const lines = [];
  for (const line of value.lines) {
    if (!text(line?.choice_slug, 80) || !text(line?.product_name, 160) || !money(line?.line_total)) return null;
    const options = Array.isArray(line.options)
      ? line.options.map((option) => ({
        group: text(option?.group_name, 120),
        name: text(option?.option_name, 120),
        priceAdjustment: money(option?.price_adjustment),
        source: option?.source === "vehicle" || option?.source === "wheelbase" || option?.source === "roof" || option?.source === "customer" ? option.source : "",
      }))
      : [];
    if (options.some((option) => !option.group || !option.name || !option.priceAdjustment)) return null;
    lines.push({
      choiceSlug: line.choice_slug,
      name: line.product_name,
      lineTotal: line.line_total,
      options,
    });
  }
  return {
    token: value.build_review_token,
    fullTotal: value.full_total,
    currency: value.currency,
    fingerprint,
    make: text(value.make, 100),
    model: text(value.model, 100),
    wheelbaseLabel: text(value.wheelbase_label, 50),
    lines,
  };
}
