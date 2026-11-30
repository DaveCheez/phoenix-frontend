const KEY = /^[A-Za-z0-9_-]{8,80}$/;

export function createIdempotencyKey() {
  const key = globalThis.crypto.randomUUID();
  if (!KEY.test(key)) throw new Error("The idempotency key could not be created.");
  return key;
}

export function transferAction({ pending, addedTokens, token }) {
  if (pending?.key && pending.body && pending.token) {
    return { type: "retry", key: pending.key, body: pending.body, token: pending.token };
  }
  if (token && Array.isArray(addedTokens) && addedTokens.includes(token)) return { type: "added" };
  if (!token) return { type: "review" };
  return { type: "add" };
}
