/** Availability only. This is not an authentication check and holds no secret. */
export function builderEnabled(value) {
  if (value === true) return true;
  if (typeof value !== "string") return false;
  return value.trim().toLowerCase() === "true";
}
