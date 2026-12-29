/** What is checked. `ok` gets the answer's status and where it forwards to. */
export const SERVICES = [
  { id: "website", name: "Website", about: "koalaclient.net", url: "https://koalaclient.net/", ok: (status) => status === 200 },
  { id: "api", name: "Player service", about: "Shows who else plays Koala Client. Made for a coming version.", url: "https://api.koalaclient.net/healthz", ok: (status) => status === 200 },
  { id: "discord", name: "Discord link", about: "discord.koalaclient.net", url: "https://discord.koalaclient.net/", ok: (status, to) => status === 302 && to.startsWith("https://discord.gg/") },
];

export async function check(service, get = fetch) {
  try {
    const res = await get(service.url, { redirect: "manual", headers: { "User-Agent": "KoalaClientStatus" }, signal: AbortSignal.timeout(10_000) });
    await res.body?.cancel();
    return service.ok(res.status, res.headers.get("location") ?? "");
  } catch {
    return false;
  }
}
