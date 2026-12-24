// What a link is: a kind of page of a platform (platforms.ts), and the parameters its address names. Text alone is
// read; nothing is opened and no page is looked into.
import { actionsOf } from "./plan.js";
import { PLATFORMS, WEB, type Address, type Page, type Params, type Platform } from "./platforms.js";

export interface Target {
  platform: Platform;
  page: Page;
  // What the address names, by the endpoints' own parameter names.
  params: Params;
  // The link as it is shown, kept with the export and sent: rebuilt from what was read of it.
  link: string;
  // Which of the page's lists of posts its tab shows; null where the address names a tab that is none of them.
  tab?: number | null;
  // What is not offered for this very address.
  without?: readonly string[];
}
export type Recognised =
  | { kind: "target"; target: Target }
  // An app's short link: it does not say which of these it is, so the person does.
  | { kind: "short"; platform: Platform; choices: Target[] }
  // `whole`: the same with its query, where it had one: what the page is may depend on it, so the person can choose it.
  | { kind: "web"; link: string; whole?: string }
  // `say` absent: a page of the platform, and not one the extension knows.
  | { kind: "hint"; platform: Platform; say?: { zh: string; en: string } }
  | { kind: "none"; why: "empty" | "not_link" | "private" | "cut" };

const hostFits = (host: string, given: string): boolean => (host.startsWith("*.") ? given.endsWith(host.slice(1)) : given === host);

// The parts an address names, or null when the link is not of this form.
export function read(address: Address, url: URL): Params | null {
  if (!address.hosts.some((host) => hostFits(host, url.hostname))) return null;
  let path = url.pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    // Not percent-encoded text: read as it stands.
  }
  const found = address.path.exec(path);
  if (!found) return null;
  const parts: Params = {};
  const take = (match: RegExpExecArray): void => {
    for (const [name, value] of Object.entries(match.groups ?? {})) if (value !== undefined) parts[name] = value;
  };
  take(found);
  for (const [key, pattern] of Object.entries(address.query ?? {})) {
    const match = pattern.exec(url.searchParams.get(key) ?? "");
    if (!match) return null;
    take(match);
  }
  for (const [key, pattern] of Object.entries(address.maybe ?? {})) {
    const match = pattern.exec(url.searchParams.get(key) ?? "");
    if (match) for (const [name, value] of Object.entries(match.groups ?? {})) parts[name] = value!.toLowerCase();
  }
  return parts;
}

// The link the page is asked by: rebuilt from its parts where its address says how, else its host and path. Whatever
// else was in the address bar (a session's token, a tracking code) stays there.
const bare = (url: URL): string => `https://${url.hostname}${url.pathname}`;
const linkOf = (address: Address, url: URL, parts: Params): string => {
  if (address.url) return address.url(parts);
  const kept = Object.keys({ ...address.query, ...address.maybe }).filter((key) => url.searchParams.has(key)).map((key) => `${key}=${encodeURIComponent(url.searchParams.get(key) ?? "")}`);
  return bare(url) + (kept.length > 0 ? `?${kept.join("&")}` : "");
};

// The first link in what was pasted: a link alone, or an app's share text around one. One without its scheme too.
// "cut": letters of another script run straight on from it, or dots stand for the rest: where it ends cannot be told.
export function linkIn(text: string): URL | "cut" | null {
  const given = text.trim();
  const found = /https?:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/i.exec(given) ?? /(?<![\w@./-])(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]*)?/i.exec(given);
  if (!found) return null;
  let [link] = found;
  // A link alone is taken whole, whatever script it is in.
  if (found.index === 0 && !/\s/.test(given)) link = given;
  else if ((/^\p{L}/u.test(given.slice(found.index + link.length)) && !/\/$/.test(link)) || given[found.index + link.length] === "…" || link.endsWith("...")) return "cut";
  try {
    const url = new URL(/^https?:/i.test(link) ? link.replace(/[.,!?;:)'\]]+$/, "") : `https://${link}`);
    return url.username || url.password ? null : url;
  } catch {
    return null;
  }
}

// A page only this computer or its network can open: nothing of it is sent anywhere.
const isPrivate = (url: URL): boolean =>
  !url.hostname.includes(".") || /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[)/.test(url.hostname) || /\.(local|localhost|internal|lan|home|test|corp|intranet)$/.test(url.hostname) || url.port !== "";

// A query that may be somebody's way in or say who they are, by its name: never part of a link that is sent.
const SECRET = /token|key|sig|auth|pass|ticket|sess|sid|secret|jwt|otp|cred|csrf|nonce|code|state|mail|phone|user|openid|uid|account|^utm_|clid$/i;

// The words searched for, as a person reads them. Xiaohongshu writes them into its address encoded twice.
function searched(given: string): string {
  let words = given;
  if (/%[0-9A-F]{2}/i.test(words)) {
    try {
      words = decodeURIComponent(words);
    } catch {
      // A percent sign of the person's own.
    }
  }
  return words.replace(/\s+/g, " ").trim();
}

export function recognise(text: string, platforms: readonly Platform[] = PLATFORMS): Recognised {
  if (text.trim() === "") return { kind: "none", why: "empty" };
  const url = linkIn(text);
  if (url === "cut") return { kind: "none", why: "cut" };
  if (!url || !/^https?:$/.test(url.protocol)) return { kind: "none", why: "not_link" };
  for (const platform of platforms) {
    for (const address of platform.short ?? []) {
      if (!read(address, url)) continue;
      // Its own part of the path and no more: a share text's words may stand right behind it.
      const link = `https://${url.hostname}${address.path.exec(url.pathname)![0]}`;
      const choices = platform.pages.filter((page) => page.is !== "product").map((page): Target => ({ platform, page, params: { url: link }, link })).filter((target) => actionsOf(target).length > 0);
      return { kind: "short", platform, choices };
    }
    for (const page of platform.pages) {
      for (const address of page.at) {
        const parts = read(address, url);
        if (!parts) continue;
        const link = linkOf(address, url, parts);
        // Names that are not an endpoint's parameters were only for writing the link again.
        const params = Object.fromEntries(Object.entries(parts).filter(([name]) => ["id", "username", "domain", "region", "lang", "query"].includes(name)));
        if (params.query) params.query = searched(params.query);
        const shown = url.pathname + url.search;
        const lists = page.posts ?? page.search;
        const listed = lists?.lists.findIndex((each) => each.tab?.test(shown)) ?? -1;
        const without = page.without?.(url) ?? [];
        return { kind: "target", target: { platform, page, params: { ...params, url: link }, link, tab: listed >= 0 ? listed : lists?.tabs?.test(shown) ? null : 0, ...(without.length > 0 ? { without } : {}) } };
      }
    }
    for (const hint of platform.hints ?? []) if (read(hint.at, url)) return { kind: "hint", platform, say: hint.say };
  }
  // A page of a platform it knows, and not one it can name: said so. Read as any web page it would be the page a
  // visitor who is not signed in gets, and its address may carry a session.
  const known = platforms.find(({ pages, short = [] }) => [...pages.flatMap((page) => page.at), ...short].some(({ hosts }) => hosts.some((host) => hostFits(host, url.hostname))));
  if (known) return { kind: "hint", platform: known };
  if (isPrivate(url)) return { kind: "none", why: "private" };
  const link = bare(url);
  const kept = [...url.searchParams].filter(([name, value]) => !SECRET.test(name) && value.length <= 200);
  return { kind: "web", link, ...(kept.length > 0 ? { whole: `${link}?${new URLSearchParams(kept).toString()}` } : {}) };
}

export const WEB_PLATFORM: Platform = { id: WEB.id, name: WEB.name, pages: [] };
// Any other page as a target: its one job is its text.
export const webTarget = (link: string): Target => ({ platform: WEB_PLATFORM, page: { is: "webpage", at: [], example: link, text: WEB.text }, params: { url: link }, link });
