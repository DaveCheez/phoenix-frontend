import { defineEventHandler, setResponseHeader } from "h3";

import { djangoFetch } from "../../utils/django";
import { throwPublicProxyError } from "../../utils/publicProxy";

export default defineEventHandler(async (event) => {
  setResponseHeader(event, "Cache-Control", "private, no-store");
  try {
    return await djangoFetch(event, "builder/catalogue/");
  } catch (error: any) {
    throwPublicProxyError("builder catalogue", error);
  }
});
