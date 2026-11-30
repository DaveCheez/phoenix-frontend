const SLUG = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
const TOKEN = /^[0-9a-f]{64}$/;
const QUOTE_KEYS = new Set(["vehicle_slug", "wheelbase", "roof_variant", "lines"]);
const LINE_KEYS = new Set(["choice_slug", "option_ids", "quantity"]);
const ADD_KEYS = new Set([...QUOTE_KEYS, "build_review_token"]);

function fail(code = "BUILD_REQUEST_INVALID", error = "The build request is not valid.") {
  return { ok: false, code, error };
}

function isSlug(value) {
  return typeof value === "string" && SLUG.test(value);
}

export function allowQuoteBody(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return fail();
  if (Object.keys(value).some((key) => !QUOTE_KEYS.has(key))) return fail();
  if (!isSlug(value.vehicle_slug) || !isSlug(value.wheelbase)) return fail();
  let roof = null;
  if (Object.prototype.hasOwnProperty.call(value, "roof_variant") && value.roof_variant != null) {
    if (!isSlug(value.roof_variant)) return fail();
    roof = value.roof_variant;
  }
  if (!Array.isArray(value.lines) || value.lines.length < 1 || value.lines.length > 20) return fail();
  const lines = [];
  const seen = new Set();
  for (const line of value.lines) {
    if (!line || typeof line !== "object" || Array.isArray(line)) return fail();
    if (Object.keys(line).some((key) => !LINE_KEYS.has(key))) return fail();
    if (!isSlug(line.choice_slug) || seen.has(line.choice_slug)) return fail();
    seen.add(line.choice_slug);
    const quantity = line.quantity == null ? 1 : line.quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) return fail();
    if (line.option_ids != null && !Array.isArray(line.option_ids)) return fail();
    const optionIds = [];
    for (const id of line.option_ids || []) {
      if (!Number.isInteger(id) || id <= 0) return fail();
      optionIds.push(id);
    }
    lines.push({ choice_slug: line.choice_slug, option_ids: optionIds, quantity });
  }
  return {
    ok: true,
    body: {
      vehicle_slug: value.vehicle_slug,
      wheelbase: value.wheelbase,
      roof_variant: roof,
      lines,
    },
  };
}

export function allowAddBuildBody(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return fail();
  if (Object.keys(value).some((key) => !ADD_KEYS.has(key))) return fail();
  if (typeof value.build_review_token !== "string" || !TOKEN.test(value.build_review_token)) {
    return fail("BUILD_REVIEW_REQUIRED", "Review the build before adding it to the basket.");
  }
  const quote = allowQuoteBody({
    vehicle_slug: value.vehicle_slug,
    wheelbase: value.wheelbase,
    roof_variant: value.roof_variant,
    lines: value.lines,
  });
  if (!quote.ok) return quote;
  return { ok: true, body: { ...quote.body, build_review_token: value.build_review_token } };
}
