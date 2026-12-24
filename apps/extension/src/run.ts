// Running a job. The state is one plain record (Job), and money and record move together:
//
//   before   a request that may cost is written down as open (its key, its most, when) and that is on the disk before
//            it is sent. If it cannot be written, it is not sent, and the job is over.
//   after    what the answer cost and what it delivered are written in one step.
//   no answer   the service's record of the key is asked first, which is free. Charged: the saved result is read by
//            its number, never bought again. Nothing there: the same key is sent once more, if it is surely still
//            good. Neither: the job is over, and the request stays open, as an amount that is not confirmed.
//
// A part of a job has one key for good, so whatever stops the job, going on cannot buy that part twice.
import { ApiError, type Api, type ApiErrorBody, type Costly, type Item, type Reply } from "./api.js";
import { entry, type Price } from "./catalog.js";
import type { Login } from "./login.js";
import { listQuote, SHORT_MINUTES, type JobKind, type Prices } from "./plan.js";
import type { Params } from "./platforms.js";

export interface Open {
  // What it is for, the key it was sent under, the most it may cost, and when it was first sent, by the service's clock.
  name: string;
  key: string;
  cap: number;
  at: number;
}
export interface Clip {
  // The post the text is of, as the list gave it.
  post: Item;
  state: "waiting" | "done" | "failed" | "ask";
  // The most it may cost: what the person was shown for it, or agreed to since.
  most: number;
  text?: Item;
  // A long video's job on the service, and when to ask for it; each asking is a request of its own.
  job?: string;
  due?: number;
  turn?: number;
  // Longer than its price allowed for: what it would cost, to be agreed to.
  ask?: number;
  error?: ApiErrorBody;
}
// Where the replies under one comment stand: the page to ask for next, and how it ended.
export interface Thread {
  page: number;
  cursor?: string;
  got: number;
  end?: "all" | "failed" | "cut";
}

export interface Job {
  id: string;
  // The key it is run and paid with (the service's ID of it): no other goes on with it or sees it.
  owner: string;
  kind: JobKind;
  platform: string;
  page: string;
  // The link it is of, and what to call it: the post's or account's own title once one is known.
  link: string;
  title?: string;
  capability: string;
  params: Params;
  opens?: { capability: string; read: "id" | "author.id"; params: Params; into: Params };
  want: number;
  // The most it may cost, in millionths of a dollar: what the person was shown.
  most: number;
  prices: Prices;
  replies?: { capability: string; by: "id" | "ext.replies_token"; postId?: string };
  // The transcript endpoint a list of videos can go on to.
  transcript?: string;
  // Everything on the list is a video, though the rows do not say so.
  videos?: true;
  startedAt: number;
  finishedAt?: number;
  // `paused` can be gone on with; `done` is over, whole or not: nothing is sent for it again.
  state: "running" | "paused" | "done";
  // Why it is not running, where the person or an error stopped it.
  stopped?: true;
  failure?: ApiErrorBody;
  // How its list ended.
  ended?: "items" | "no_more" | "max_spend" | "expired";
  collection?: string;
  // How many the service says it collected; `gone`: those not here can no longer be read.
  count: number;
  gone?: true;
  // Confirmed: the list's own total beside everything else's. What is open is not in here.
  spent: { list: number; calls: number };
  open: Open[];
  // Paid for and never had, by name, and why: a part is not bought a second time.
  lost?: { [name: string]: string };
  rows: Item[];
  replyRows: Item[];
  threads: { [comment: string]: Thread };
  repliesCut?: boolean;
  clips: Clip[];
}

// What it cost, as the screen and every file say it: confirmed, and the most that requests with no known outcome may
// have cost on top. What the service says it did not charge for is in neither.
export const spentOf = (job: Job): number => job.spent.list + job.spent.calls;
export const heldOf = (job: Job): number => job.open.reduce((sum, each) => sum + each.cap, 0);

export interface Runner {
  login: Login;
  // Written to the disk before it returns; it throws when it cannot be.
  save: (job: Job) => Promise<void>;
  show: (job: Job) => void;
  stop: { asked: boolean };
}
const at = (item: Item, path: string): unknown => path.split(".").reduce<any>((value, name) => value?.[name], item);
const failed = (error: unknown): ApiErrorBody => (error instanceof ApiError ? error.body : { code: "unknown" });
const priceOf = (job: Job, capability: string): Price => job.prices[capability] ?? entry(capability).price;
// What concerns the whole job, not one comment or one video of it.
const HALTS = ["insufficient_balance", "key_budget_exceeded", "key_scope_denied", "unauthorized", "account_suspended", "network", "rate_limited", "cost_cap_exceeded", "uncharged_cost_limit", "storage", "signed_out", "unsure", "expired", "unknown"];
// Asked again, the answer would be the same.
const FINAL = ["not_found", "invalid_params", "request_not_served", "result_expired", "result_not_found", "declined"];
const isFinal = (error: ApiErrorBody | undefined): boolean => FINAL.includes(error?.code ?? "") && error?.why !== "job_gone";
const spoken = (job: Job): boolean => job.kind === "transcript" || job.kind === "transcripts";

export async function run(job: Job, runner: Runner): Promise<Job> {
  const { login, show, stop } = runner;
  // One account in three places: the one shown, the one that pays, the one the export is kept under.
  if (job.state === "done" || login.account?.keyId !== job.owner) return job;
  job.state = "running";
  delete job.stopped;
  delete job.failure;
  try {
    await save(job, runner);
    show(job);
    if (job.opens) await open(job, runner);
    if (spoken(job)) await clips(job, runner);
    else if (job.kind === "text") await text(job, runner);
    else await list(job, runner);
  } catch (error) {
    job.failure ??= failed(error);
  }
  const { failure } = job;
  const over = failure ? ["storage", "expired"].includes(failure.code) || isFinal(failure) : finished(job);
  job.state = over ? "done" : "paused";
  if (!over && !failure && stop.asked) job.stopped = true;
  if (over) job.finishedAt = Date.now();
  // What it delivered is in memory still, and can be downloaded, if this last writing fails; it is over then too.
  await save(job, runner).catch(() => void (job.state = "done"));
  show(job);
  return job;
}

const finished = (job: Job): boolean => {
  if (spoken(job)) return job.clips.every((clip) => clip.state === "done" || (clip.state === "failed" && isFinal(clip.error)));
  if (job.kind === "text") return job.rows.length > 0;
  return job.ended !== undefined && (job.gone === true || job.rows.length >= job.count) && (!job.replies || job.repliesCut === true || threadsLeft(job).length === 0);
};

// A disk that does not take it ends the job for good: nothing is sent that cannot be written down.
async function save(job: Job, runner: Runner): Promise<void> {
  try {
    await runner.save(job);
  } catch {
    job.failure = { code: "storage" };
    throw new ApiError(job.failure);
  }
}

// As many at a time as the account may send. The first error that concerns them all is the last thing begun; what is
// under way is waited for, since it is paid for.
async function together(runner: Runner, most: number, work: () => Promise<boolean>): Promise<void> {
  let halted: unknown;
  const worker = async (): Promise<void> => {
    while (!runner.stop.asked && !halted) {
      try {
        if (!(await work())) return;
      } catch (error) {
        halted ??= error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(runner.login.api.concurrent, Math.max(1, most)) }, worker));
  if (halted) throw halted;
}

// --- paying ---------------------------------------------------------------------------------------------------------------
// How long the service knows a call's key, and goes on with a collection by the key that opened it: 24 hours and one
// hour, a little under each, counted by the service's own clock. Where that cannot be told, it is over.
const LIST = "list";
const fresh = (open: Open, api: Api): boolean => (api.time() ?? Infinity) - open.at < (open.name === LIST ? 55 * 60_000 : 23 * 3_600_000);
// Asks what time it is there, where it is not known: free.
const timed = async (api: Api): Promise<unknown> => api.time() ?? api.account();
// Written down before it is sent.
async function opened(job: Job, runner: Runner, name: string, cap: number): Promise<Open> {
  const open: Open = { name, key: `${job.id}:${name}`, cap, at: runner.login.api.time() ?? 0 };
  job.open.push(open);
  try {
    await save(job, runner);
  } catch (error) {
    closed(job, open);
    throw error;
  }
  return open;
}
const closed = (job: Job, open: Open): void => void (job.open = job.open.filter((each) => each !== open));
// Asked right before each sending, after whatever was waited for: what may have been charged goes out again only while
// its key is good, and nothing goes out once the disk has failed.
const costly = (job: Job, runner: Runner, open: Open, sent: boolean): Costly => ({ sent, may: (out) => (job.failure ? job.failure.code : out && !fresh(open, runner.login.api) ? "expired" : null) });

// One request that may cost, and what its answer brings (`take`), written as one step. Throws the service's error, its
// cost already counted.
async function pay(job: Job, runner: Runner, name: string, capability: string, params: Params, cap: number, take: (reply: Reply) => void): Promise<void> {
  const { api } = runner.login;
  if (job.lost?.[name]) throw new ApiError({ code: job.lost[name] });
  await timed(api);
  // Looked at and written down with nothing waited for between: others are asking for a share of the same most.
  const before = job.open.find((each) => each.name === name);
  if (!before && spentOf(job) + heldOf(job) + cap > job.most) throw new ApiError({ code: "over_most" });
  const open = before ?? (await opened(job, runner, name, cap));
  // Its outcome is known: what it cost is counted, once, beside what it brought or why it brought nothing.
  const settled = async (charged: number, brought: Reply | string): Promise<void> => {
    closed(job, open);
    job.spent.calls += charged;
    if (typeof brought !== "string") take(brought);
    else if (charged > 0) job.lost = { ...job.lost, [name]: brought };
    await save(job, runner);
  };
  for (let sent = before !== undefined, turn = 0; turn < 6; turn += 1) {
    if (sent) {
      const was = await api.lookup(open.key);
      if (was.state === "in_progress") {
        await api.sleep(5_000);
        continue;
      }
      if (was.state === "failed") {
        const code = was.error ?? "not_found";
        await settled(was.charged, code);
        throw new ApiError({ code });
      }
      if (was.state === "settled") {
        let reply;
        try {
          reply = await api.result(was.id!);
        } catch (error) {
          // Paid for, and no longer kept.
          if (isFinal(failed(error))) await settled(was.charged, failed(error).code);
          throw error;
        }
        return settled(was.charged, reply);
      }
    }
    let reply: Reply | undefined;
    try {
      reply = await api.call(capability, params, { cap: open.cap, key: open.key, ...costly(job, runner, open, sent) });
    } catch (error) {
      const failure = failed(error);
      if (failure.unsure && (failure.code === "expired" || job.failure)) throw error;
      if (!failure.unsure) {
        await settled(failure.charged ? Math.round(Number(failure.amount ?? 0) * 1_000_000) : 0, failure.code);
        throw error;
      }
    }
    // An answer given again does not say what it cost: the record does.
    if (reply && !reply.replayed) return settled(reply.charged, reply);
    sent = true;
  }
  throw new ApiError({ code: "unsure" });
}

// What the link does not say, from the endpoint that reads it.
async function open(job: Job, runner: Runner): Promise<void> {
  const { capability, read, params, into } = job.opens!;
  await pay(job, runner, "open", capability, params, priceOf(job, capability).call, ({ data }) => {
    const found = at(data.item ?? {}, read);
    if (typeof found !== "string" || found === "") return;
    job.params = { ...into, id: found };
    if (job.replies && job.replies.postId === undefined) job.replies.postId = found;
    named(job, read === "author.id" ? data.item.author?.name : titleOf(data.item));
    delete job.opens;
  });
  if (job.opens) throw new ApiError({ code: "not_found" });
  runner.show(job);
}

const named = (job: Job, title: string | null | undefined): void => {
  if (title) job.title ??= title;
};
export const titleOf = (item: Item): string => String(item.title || item.text || "").replace(/\s+/g, " ").trim().slice(0, 80);

// What the files and the panel use of an item, and no more: the rest is not kept.
const FIELDS = ["id", "url", "final_url", "type", "title", "text", "markdown", "published_at", "metrics", "rating", "variant", "version", "votes", "reply", "owner_reply", "images", "hashtags", "root_id", "parent_id", "post_id", "segments"];
const EXT = ["markdown", "score", "ip_location", "duration", "danmaku", "replies_token"];
const pick = (from: Item | null | undefined, names: readonly string[]): Item => Object.fromEntries(names.filter((name) => from?.[name] !== undefined && from[name] !== null).map((name) => [name, from![name]]));
export function slim(item: Item): Item {
  const ext = pick(item.ext, EXT);
  return {
    ...pick(item, FIELDS),
    ...(item.author ? { author: pick(item.author, ["name", "username"]) } : {}),
    ...(Object.keys(ext).length > 0 ? { ext } : {}),
    ...(item.post ? { post: { ...pick(item.post, ["title", "text", "duration", "published_at", "url", "metrics"]), ...(item.post.author ? { author: pick(item.post.author, ["name", "username"]) } : {}) } } : {}),
  };
}

// --- a page's text ----------------------------------------------------------------------------------------------------------

async function text(job: Job, runner: Runner): Promise<void> {
  if (job.rows.length > 0) return;
  await pay(job, runner, "text", job.capability, job.params, priceOf(job, job.capability).call, ({ data }) => {
    job.rows = [slim(data.item)];
    job.count = 1;
    named(job, titleOf(data.item));
  });
}

// --- videos to text: one, or many of a list -----------------------------------------------------------------------------------

async function clips(job: Job, runner: Runner): Promise<void> {
  const { login, show } = runner;
  // Tried and failed before the job was gone on with: once more, but for those the answer will not change.
  for (const clip of job.clips) if (clip.state === "failed" && !isFinal(clip.error)) clip.state = "waiting";
  const busy = new Set<Clip>();
  await together(runner, job.clips.length, async () => {
    const [clip] = job.clips.filter((each) => each.state === "waiting" && !busy.has(each)).sort((a, b) => (a.due ?? 0) - (b.due ?? 0));
    if (!clip) return false;
    // Due at once where the computer slept meanwhile.
    const wait = (clip.due ?? 0) - (login.api.time() ?? Infinity);
    if (wait > 0) {
      await login.api.sleep(Math.min(wait, 1_000));
      return true;
    }
    busy.add(clip);
    await transcribe(job, clip, runner).finally(() => busy.delete(clip));
    show(job);
    return true;
  });
  const [only] = job.clips;
  if (job.kind === "transcript" && only?.error) throw new ApiError(only.error);
}

// One step of turning a video into text: hand it over, or ask for what became of it. A long video is handed over free
// and charged only when its words are collected, so its cost is known, and agreed to, before.
async function transcribe(job: Job, clip: Clip, runner: Runner): Promise<void> {
  const { api } = runner.login;
  const later = (ms: number): void => void (clip.due = (api.time() ?? 0) + ms);
  delete clip.error;
  const next = (): void => void (clip.turn = (clip.turn ?? 0) + 1);
  const params = clip.job ? { job: clip.job } : job.kind === "transcript" ? job.params : paramsOfPost(job.capability, clip.post);
  try {
    await pay(job, runner, `v:${job.clips.indexOf(clip)}:${clip.turn ?? 0}`, job.capability, params, clip.most, ({ data: { item } }) => {
      next();
      if (item?.status === "processing") {
        clip.job = item.job;
        later(Math.max(3, item.retry_after_seconds ?? 15) * 1_000);
        return;
      }
      clip.state = "done";
      clip.text = slim(item);
      delete clip.job;
      if (job.kind === "transcript") named(job, titleOf(clip.text.post ?? {}));
    });
  } catch (error) {
    const failure = failed(error);
    if (failure.code === "max_price_exceeded" && clip.job) {
      const { call, minute } = priceOf(job, job.capability);
      clip.ask = Math.round(Number(failure.required ?? 0) * 1_000_000) || call + minute * 120;
      clip.state = "ask";
      return next();
    }
    // No room for one more long video: it waits for those handed over before it to be collected.
    if (failure.code === "rate_limited" && failure.retry === "after_fix" && job.clips.some((each) => each !== clip && each.job && each.state === "waiting")) {
      return later(15_000);
    }
    if (HALTS.includes(failure.code)) throw error;
    clip.state = "failed";
    clip.error = failure;
    // Lost for good, and not charged for: asked again, it is handed over anew.
    if (failure.why === "job_gone") {
      delete clip.job;
      next();
    }
  }
}

// What the longer videos would cost, and the person's answer to it. A length is told from its price: the list's own
// may be wrong.
export function askedFor(job: Job): { count: number; cost: number; minutes: number | null } | null {
  const asking = job.clips.flatMap((clip) => (clip.ask === undefined ? [] : [clip.ask]));
  if (asking.length === 0) return null;
  const { call, minute } = priceOf(job, job.capability);
  const minutes = (asking[0]! - call) / Math.max(1, minute);
  return { count: asking.length, cost: asking.reduce((sum, ask) => sum + ask, 0), minutes: Number.isInteger(minutes) && minutes > SHORT_MINUTES ? minutes : null };
}
export function answer(job: Job, yes: boolean): void {
  for (const clip of job.clips) {
    if (clip.ask === undefined) continue;
    if (yes) {
      job.most += Math.max(0, clip.ask - clip.most);
      clip.most = Math.max(clip.most, clip.ask);
      clip.state = "waiting";
      clip.due = 0;
    } else {
      clip.state = "failed";
      clip.error = { code: "declined" };
    }
    delete clip.ask;
  }
  if (!yes && finished(job)) job.state = "done";
}

// How one of a list's posts is named to the endpoint that turns it into text.
export function paramsOfPost(capability: string, post: Item): Params {
  const { takes } = entry(capability);
  return takes.includes("id") && typeof post.id === "string" ? { id: post.id } : { url: String(post.url ?? "") };
}

// --- a list, and the replies under it ------------------------------------------------------------------------------------------

async function list(job: Job, runner: Runner): Promise<void> {
  const { login: { api }, show, stop } = runner;
  // What was collected and not read yet, first: it is paid for.
  await readRows(job, runner);
  // The same each time the collection is asked: the replies have the rest.
  const { most } = listQuote(job.prices, job.capability, job.want);
  const page = entry(job.capability).page ?? 20;
  let onceMore = true;
  while (!stop.asked && job.ended === undefined) {
    // A few pages a request, more as it grows: progress shows, and a stop takes effect within seconds.
    const items = Math.min(job.want, job.count + Math.max(page * 3, Math.ceil(job.count / 4)));
    await timed(api);
    const before = job.open.find((each) => each.name === LIST);
    const open = before ?? (await opened(job, runner, LIST, Math.max(0, most - job.spent.list)));
    let answer;
    try {
      // By its number it takes no new page after its hour, and says what it charged. By its key it would begin anew.
      answer = await api.collect({ capability: job.capability, params: job.params, items, max: most, id: job.collection, key: open.key, costly: job.collection ? undefined : costly(job, runner, open, before !== undefined) });
    } catch (error) {
      const failure = failed(error);
      if (failure.charged === false && !failure.unsure && !before) closed(job, open);
      throw error;
    }
    closed(job, open);
    job.collection = answer.collection_id;
    job.count = answer.items_collected;
    // The service's own total of this collection, whatever was lost on the way.
    job.spent.list = Math.round(Number(answer.charged) * 1_000_000);
    if (answer.stopped === "no_more" || answer.stopped === "max_spend" || answer.stopped === "expired") job.ended = answer.stopped;
    else if (answer.stopped === "items" && items >= job.want) job.ended = "items";
    await save(job, runner);
    show(job);
    await readRows(job, runner);
    if (answer.stopped === "balance") throw new ApiError({ code: await whyNoMoney(job, runner) });
    if (answer.stopped !== "failed") {
      onceMore = true;
      continue;
    }
    const failure: ApiErrorBody = { ...answer.failure?.detail, code: answer.failure?.code ?? "upstream_failed" };
    // The page that failed is asked for once more before the person hears of it.
    if (!onceMore || !["upstream_failed", "timeout", "upstream_busy"].includes(failure.code)) throw new ApiError(failure);
    onceMore = false;
    await api.sleep(5_000);
  }
  if (job.replies && !stop.asked) await repliesOf(job, runner);
}
// The service says "balance" for the account's and for the key's own limit alike: the account tells which.
async function whyNoMoney(job: Job, { login }: Runner): Promise<string> {
  const account = await login.api.account().catch(() => null);
  const { call } = priceOf(job, job.capability);
  return account && account.budget !== null && account.budget < call && account.balance >= call ? "key_budget_exceeded" : "insufficient_balance";
}

// The items the service holds and this computer does not, a few hundred at a time, each lot kept before the next is
// asked for. Free, for a day after they were collected.
async function readRows(job: Job, runner: Runner): Promise<void> {
  while (job.collection && job.rows.length < job.count && !job.gone) {
    let got;
    try {
      got = await runner.login.api.collected(job.collection, job.rows.length);
    } catch (error) {
      if (!isFinal(failed(error))) throw error;
      got = { items: [], next: null };
    }
    job.rows.push(...got.items.map(slim));
    if (got.next === null && job.rows.length < job.count) job.gone = true;
    if (job.kind === "posts") named(job, ownerOf(job.rows));
    await save(job, runner);
    runner.show(job);
  }
}
// Whose posts they are: the account's own name, which is on most of them (some are made with others).
const ownerOf = (rows: readonly Item[]): string | undefined => {
  const count = new Map<string, number>();
  for (const { author } of rows) if (author?.name ?? author?.username) count.set(author.name ?? author.username, (count.get(author.name ?? author.username) ?? 0) + 1);
  const [first] = [...count].sort((a, b) => b[1] - a[1]);
  return first && first[1] * 2 > rows.length ? first[0] : undefined;
};

const replyKey = (job: Job, row: Item): string | undefined => {
  const value = at(row, job.replies?.by ?? "id");
  return typeof value === "string" && value !== "" ? value : undefined;
};
const answersOf = (row: Item): number => row.metrics?.comments ?? 0;
// The comments whose replies are still to be had: never asked for, or stopped or failed on the way.
const threadsLeft = (job: Job): Item[] => job.rows.filter((row) => answersOf(row) > 0 && replyKey(job, row) !== undefined && !["all", "cut"].includes(job.threads[row.id]?.end ?? ""));

async function repliesOf(job: Job, runner: Runner): Promise<void> {
  const { capability, postId } = job.replies!;
  const { call } = priceOf(job, capability);
  const takesPost = entry(capability).takes.includes("post_id");
  // One whose answer was lost goes first: it is paid for already.
  const lost = (row: Item): number => (job.open.some((each) => each.name.startsWith(`r:${row.id}:`)) ? 0 : 1);
  const queue = threadsLeft(job).sort((a, b) => lost(a) - lost(b));
  const seen = new Set(job.replyRows.map((each) => `${each.root_id} ${each.id}`));
  delete job.repliesCut;
  await together(runner, queue.length, async () => {
    const row = queue.shift();
    if (!row || job.repliesCut) return false;
    const { id } = row;
    const thread = (job.threads[id] ??= { page: 1, got: 0 });
    delete thread.end;
    const params = { id: replyKey(job, row)!, ...(takesPost ? { post_id: row.post_id ?? postId ?? "" } : {}), ...(thread.cursor ? { cursor: thread.cursor } : {}) };
    try {
      await pay(job, runner, `r:${id}:${thread.page}`, capability, params, call, ({ data, page }) => {
        const news = ((data.items ?? []) as Item[]).filter((each) => !seen.has(`${id} ${each.id}`));
        for (const each of news) seen.add(`${id} ${each.id}`);
        job.replyRows.push(...news.map((each) => ({ ...slim(each), root_id: id })));
        thread.got += news.length;
        thread.page += 1;
        if (page?.has_more && page.next_cursor) thread.cursor = page.next_cursor;
        else {
          delete thread.cursor;
          // The service says there is no more; a page that ends short of that says so too.
          thread.end = page?.has_more ? "cut" : "all";
        }
      });
      if (!thread.end) queue.unshift(row);
    } catch (error) {
      const { code } = failed(error);
      if (code === "over_most") job.repliesCut = true;
      // The account's own trouble, or an outcome not known, stops the export; one comment's does not.
      else if (HALTS.includes(code)) throw error;
      // Where it had got to can no longer be gone on from; starting over would pay for its pages again.
      else thread.end = isFinal({ code }) || code.startsWith("cursor_") ? "cut" : "failed";
    }
    runner.show(job);
    return true;
  });
}

// The comments with each one's replies under it, as the file has them.
export function threaded(job: Job): Item[] {
  if (job.replyRows.length === 0) return job.rows;
  const under = new Map<string, Item[]>();
  for (const reply of job.replyRows) under.set(reply.root_id, [...(under.get(reply.root_id) ?? []), reply]);
  return job.rows.flatMap((row) => [row, ...(under.get(row.id) ?? [])]);
}

// A search that came to its end with less than was asked for: there is no more of it to have.
export const searchedOut = (job: Job): boolean => job.kind === "search" && job.ended === "no_more" && job.rows.length > 0 && job.rows.length < job.want;

// How much of what was asked for is here: comments, posts, or videos turned into text.
export const gotOf = (job: Job): number => (spoken(job) ? job.clips.filter((clip) => clip.state === "done").length : job.rows.length);

// What it does not have that was asked for: said on the screen and in the files.
export interface Short {
  // The list stopped before its end: at its most, because its hour passed, or on the way.
  list?: "max_spend" | "expired" | "unfinished";
  // Paid for and not here: how many comments, posts or replies. While the job can go on they are read back for nothing.
  missing: number;
  // The comments whose replies are not all here, whatever the reason.
  threads: number;
  clips: number;
}
export function shortOf(job: Job): Short | null {
  const listed = ["comments", "reviews", "posts", "search"].includes(job.kind);
  const list = !listed || job.ended === "items" || job.ended === "no_more" || (job.ended === "max_spend" && job.count >= job.want) ? undefined : (job.ended ?? "unfinished");
  const replies = Object.values(job.threads).reduce((sum, thread) => sum + thread.got, 0) - job.replyRows.length;
  const short: Short = {
    ...(list ? { list } : {}),
    missing: Math.max(0, job.count - job.rows.length) + Math.max(0, replies),
    threads: job.replies ? job.rows.filter((row) => answersOf(row) > 0 && job.threads[row.id]?.end !== "all").length : 0,
    clips: job.kind === "transcripts" ? job.clips.length - gotOf(job) : 0,
  };
  return short.list || short.missing > 0 || short.threads > 0 || short.clips > 0 ? short : null;
}
