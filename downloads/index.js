// downloads.koalaclient.net: the installer and the launcher's updates. See README.md.
//
// The lists (`files/`) are here. The big files are in a GitHub release and pass through, so their
// address stays the same if they move. Only what release.json names is given out.
import release from "./release.json";

const GITHUB = "https://github.com/William-Papps/koala-client/releases/download";
const HEADERS = {
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex",
  "Content-Security-Policy": "default-src 'none'; sandbox",
};
const say = (status, text, more = {}) => new Response(text, { status, headers: { ...HEADERS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...more } });

export async function answer(request, list, get, assets) {
  if (request.method !== "GET" && request.method !== "HEAD") return say(405, "Only GET.", { Allow: "GET, HEAD" });
  const path = new URL(request.url).pathname;
  if (path === "/") return say(302, "", { Location: "https://koalaclient.net/download" });
  if (path === "/latest" && list.setup) return say(302, "", { Location: `/${list.setup}` });
  if (/^\/updates\/latest\.json(\.sig)?$/.test(path)) {
    const found = await assets(request);
    if (!found.ok && found.status !== 304) return say(404, "There is no release yet.");
    const made = new Response(found.body, found);
    for (const [name, value] of Object.entries({ ...HEADERS, "Cache-Control": "no-cache" })) made.headers.set(name, value);
    return made;
  }
  const name = path.slice(1);
  const file = Object.hasOwn(list.files, name) ? list.files[name] : null;
  if (!file) return say(404, "There is no such file.");
  const headers = {
    ...HEADERS,
    "Content-Type": "application/octet-stream",
    // A file never changes under its name.
    "Cache-Control": "public, max-age=31536000, immutable",
    "Accept-Ranges": "bytes",
    ETag: `"${file.sha256}"`,
    ...(name.endsWith(".exe") && { "Content-Disposition": `attachment; filename="${name}"` }),
  };
  if (request.headers.get("If-None-Match") === headers.ETag) return new Response(null, { status: 304, headers });
  if (request.method === "HEAD") return new Response(null, { headers: { ...headers, "Content-Length": String(file.size) } });
  const range = request.headers.get("Range");
  const from = await get(`${GITHUB}/${file.tag}/${name.split("/").pop()}`, { headers: range ? { Range: range } : {} });
  if (from.status === 416) return say(416, "", { "Content-Range": `bytes */${file.size}` });
  // Whole when a part was asked for is allowed; anything else isn't the file.
  const part = from.status === 206;
  if (from.status !== 200 && !part) return say(503, "Not there at the moment. Try again in a minute.", { "Retry-After": "60" });
  for (const said of ["Content-Length", "Content-Range"]) if (from.headers.get(said)) headers[said] = from.headers.get(said);
  return new Response(from.body, { status: from.status, headers });
}

export default {
  fetch: (request, env) => answer(request, release, (url, more) => fetch(url, more), (r) => env.ASSETS.fetch(r)),
};
