/** Far more than our forms need. Anything bigger is refused before we read it. */
const MAX_BODY_BYTES = 20_000;

/** The request's JSON, "too_long", or null when it is not valid JSON. */
export async function readJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return "too_long";
  try {
    return await request.json();
  } catch {
    return null;
  }
}
