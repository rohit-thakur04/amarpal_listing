/** Validate req.body (or params/query) with a Zod schema. Parsed data replaces req.body. */
export const validate = (schema, source = "body") => (req, _res, next) => {
  const parsed = schema.parse(req[source] ?? {});
  if (source === "body") req.body = parsed;
  else req.valid = { ...(req.valid || {}), [source]: parsed };
  next();
};
