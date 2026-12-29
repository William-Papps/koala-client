import { createHash } from "node:crypto";

/** An offline-mode server's UUID for `name`, as the game makes it: a made-up player's, in development. */
export function offlineUuid(name: string): string {
  const hash = createHash("md5").update(`OfflinePlayer:${name}`).digest();
  hash[6] = (hash[6] & 0x0f) | 0x30;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  return hash.toString("hex");
}
