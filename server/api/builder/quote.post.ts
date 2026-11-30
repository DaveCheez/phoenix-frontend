import { createError, defineEventHandler, readBody, setResponseHeader } from "h3";

import { allowQuoteBody } from "../../utils/builderBody.js";
import { djangoFetch } from "../../utils/django";
import { throwPublicProxyError } from "../../utils/publicProxy";

export default defineEventHandler(async (event) => {
  setResponseHeader(event, "Cache-Control", "private, no-store");
  const allowed = allowQuoteBody(await readBody(event).catch(() => null));
  if (!allowed.ok) {
    throw createError({
      statusCode: 400,
      statusMessage: allowed.error,
      data: { success: false, code: allowed.code, error: allowed.error },
    });
  }
  try {
    return await djangoFetch(event, "builder/quote/", {
      method: "POST",
      body: allowed.body,
    });
  } catch (error: any) {
    const status = Number(error?.response?.status || error?.statusCode || error?.status || 0);
    const body = error?.data || error?.response?._data;
    if (status >= 400 && status < 500 && body && typeof body.code === "string") {
      throw createError({
        statusCode: status,
        statusMessage: typeof body.error === "string" ? body.error : "The build could not be reviewed.",
        data: {
          success: false,
          code: body.code,
          error: typeof body.error === "string" ? body.error : "The build could not be reviewed.",
          ...(Array.isArray(body.invalid) ? { invalid: body.invalid } : {}),
        },
      });
    }
    throwPublicProxyError("builder quote", error);
  }
});
