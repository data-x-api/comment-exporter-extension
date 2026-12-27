// What can be done with a page, and what each job costs before it is started: about how much, and the most. The most
// is what the job is held to (the collection's `max_spend` on the service, and what is left of it here), so the
// number on the button is a promise, not an estimate.
import { entry, type Price } from "./catalog.js";
import { FILLED, type Params, type PostList, type Text } from "./platforms.js";
import type { Target } from "./recognise.js";

export type JobKind = "comments" | "reviews" | "posts" | "search" | "transcript" | "text" | "transcripts";

export interface Action {
  kind: "comments" | "reviews" | "posts" | "search" | "transcript" | "text";
  // The lists to choose from (an account's videos, its Shorts); one for the rest.
  lists: readonly PostList[];
  replies?: { list: string; by: "id" | "ext.replies_token" };
  nested?: true;
  // An endpoint asked first with the link, for what the link does not say: the post's own ID, or its author's.
  opens?: { capability: string; read: "id" | "author.id" };
  // What turns one of the posts into text, where the platform has it.
  transcript?: string;
  // The replies are the first ones only.
  first?: true;
  // Which of the lists to begin with; null: the person says.
  tab?: number | null;
  // The account of the post shown, not the page's own.
  ofAuthor?: true;
  // How many one search gives at most, and what is to be known of its results.
  most?: number;
  say?: Text;
  // The results say how many follow each author.
  fans?: true;
}

// A video up to this long is turned into text in one call; a longer one is priced by its length and confirmed.
export const SHORT_MINUTES = 5;

const fits = (capability: string, params: Params): boolean => entry(capability).takes.some((name) => ["id", "url", "username", "domain"].includes(name) && params[name] !== undefined);

export function actionsOf(target: Target): Action[] {
  const { page, params } = target;
  const actions: Action[] = [];
  const add = (capability: string | undefined, action: Omit<Action, "opens">): void => {
    if (!capability || target.without?.includes(action.kind)) return;
    if (fits(capability, params)) actions.push(action);
    else if (page.opens) actions.push({ ...action, opens: { capability: page.opens, read: "id" } });
  };
  if (page.comments) {
    const { list, replies, by = "id", nested, first } = page.comments;
    add(list, { kind: "comments", lists: [{ list }], ...(replies ? { replies: { list: replies, by } } : {}), ...(nested ? { nested } : {}), ...(first ? { first } : {}) });
  }
  if (page.reviews) add(page.reviews.list, { kind: "reviews", lists: [{ list: page.reviews.list }] });
  if (page.posts) add(page.posts.lists[0]?.list, { kind: "posts", lists: page.posts.lists, tab: target.tab ?? (target.tab === null ? null : 0), ...(page.posts.transcript ? { transcript: page.posts.transcript } : {}) });
  if (page.search && params.query) {
    const { lists, transcript, most, say, fans } = page.search;
    actions.push({ kind: "search", lists, tab: target.tab === undefined ? 0 : target.tab, most, ...(transcript ? { transcript } : {}), ...(say ? { say } : {}), ...(fans ? { fans } : {}) });
  }
  if (page.transcript) add(page.transcript, { kind: "transcript", lists: [{ list: page.transcript }] });
  if (page.text) add(page.text, { kind: "text", lists: [{ list: page.text }] });
  if (page.author && page.opens) actions.push({ kind: "posts", lists: page.author.lists, opens: { capability: page.opens, read: "author.id" }, ofAuthor: true, ...(page.author.transcript ? { transcript: page.author.transcript } : {}) });
  return actions;
}

// The parameters a call of this endpoint is sent with, of what the address named: the first it takes of an ID, a
// handle and the link; the words searched for; and what the endpoint needs besides.
export function paramsFor(capability: string, named: Params, extra: Params = {}): Params {
  const { takes } = entry(capability);
  const locator = ["id", "username", "domain", "url"].find((name) => named[name] !== undefined && takes.includes(name));
  const beside = Object.fromEntries(Object.entries({ ...FILLED[capability], ...(named.query && takes.includes("query") ? { query: named.query } : {}), ...(named.region && takes.includes("region") ? { region: named.region } : {}), ...(named.lang && takes.includes("lang") && FILLED[capability]?.lang ? { lang: named.lang } : {}), ...extra }));
  return { ...(locator ? { [locator]: named[locator]! } : {}), ...beside };
}

export interface Quote {
  // Millionths of a dollar.
  about: number;
  most: number;
}
export type Prices = { readonly [capability: string]: Price };
const priceOf = (prices: Prices, capability: string): Price => prices[capability] ?? entry(capability).price;

// Pages come shorter than usual and repeat what came before: twice the usual pages and two more is where a list stops.
const pagesFor = (capability: string, items: number): { likely: number; most: number } => {
  const likely = Math.ceil(items / Math.max(1, entry(capability).page ?? items));
  return { likely, most: likely * 2 + 2 };
};
export const listQuote = (prices: Prices, capability: string, items: number): Quote => {
  const { likely, most } = pagesFor(capability, items);
  const { call } = priceOf(prices, capability);
  return entry(capability).page === undefined ? { about: call, most: call } : { about: call * likely, most: call * most };
};
// Replies: a page for each comment that has any, at most as many pages as comments asked for.
export const repliesMost = (prices: Prices, capability: string, items: number): number => priceOf(prices, capability).call * items;

export const minutesOf = (seconds: number | null | undefined): number | null => (typeof seconds === "number" && seconds > 0 ? Math.ceil(seconds / 60) : null);
// One video to text: by its length where it is known, up to SHORT_MINUTES where it is not.
export function transcriptQuote(prices: Prices, capability: string, seconds?: number | null): Quote {
  const { call, minute } = priceOf(prices, capability);
  const known = minutesOf(seconds);
  // A length is rounded by each platform its own way: a minute's room.
  return { about: call + minute * (known ?? 1), most: call + minute * (known === null ? SHORT_MINUTES : Math.max(SHORT_MINUTES, known + 1)) };
}

export function quoteOf(prices: Prices, action: Action, choice: { list: PostList; items: number; replies: boolean }): Quote {
  const base = action.kind === "transcript" ? transcriptQuote(prices, choice.list.list) : listQuote(prices, choice.list.list, choice.items);
  const open = action.opens ? priceOf(prices, action.opens.capability).call : 0;
  const replies = choice.replies && action.replies ? repliesMost(prices, action.replies.list, choice.items) : 0;
  // Few comments have replies: a third of the pages is the usual, all of them the most.
  // An estimate says tenths of a cent and no finer; what it is at most is said exactly.
  const about = base.about + open + (replies > 0 ? Math.ceil(replies / 3_000) * 1_000 : 0);
  return { about, most: base.most + open + replies };
}
