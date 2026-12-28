// This extension's two screens: the link and what can be done with it and at what cost, and the job, with its files. What
// stands around them is the shared shell's (shell.ts).
import { consoleUrl } from "@dataxapi/definitions/urls";
import type { Item } from "./api.js";
import { browser } from "./browser.js";
import { entry, money } from "./catalog.js";
import { aboutOf, bodyOf, markdownOf, rowsOf, sheetOf } from "./files.js";
import { login, type Login } from "./login.js";
import { spentOf } from "./pay.js";
import { actionsOf, listQuote, paramsFor, quoteOf, transcriptQuote, type Action, type Prices } from "./plan.js";
import { PLATFORMS, WEB, type PostList } from "./platforms.js";
import { recognise, webTarget, type Recognised, type Target } from "./recognise.js";
import { answer, askedFor, gotOf, run, searchedOut, shortOf, titleOf, type Job } from "./run.js";
import { clock, csvOf, fileName, forPaste, htmlOf, tableOf, tsvOf, when, xlsxOf } from "./sheet.js";
import { button, cents, click, download, el, flash, h, lang, shell, site, type Child } from "./shell.js";
import { keepJob } from "./store.js";
import { saySearchedOut, sayShort, sayWeighed, TEXT } from "./text.js";
import { fansBy, limitsFor, usualBy, weighed, type Limits } from "./viral.js";
import { sayBill, sayError, sayPending } from "./words.js";

const t = TEXT[lang];
const say = (error: { code: string }): string => sayError(t, lang, error);

// --- the state ---------------------------------------------------------------------------------------------------------
interface Choice {
  // Absent where the page's tab is none of the lists: the person says which.
  list?: PostList;
  items: number;
  replies: boolean;
}
let found: Recognised = { kind: "none", why: "empty" };
// Which of a short link's kinds it is.
let shortPick = 0;
// The prices of what is offered, as the service gives them now. Nothing can be started before they are read (or could
// not be: then the ones packed with the extension stand), so what is shown is what the job is held to.
let prices: Prices = {};
let priced = false;
// Counts what is offered: a press that had to wait goes on only if it is still the same.
let offered = 0;
// A web page is read by its address without the query, unless the person says otherwise.
let withQuery = false;
let choices = new Map<number, Choice>();
// Between the press and the run: no second press counts.
let starting = false;
// Of the list that shows: which of its videos are to be turned into text, and how many are drawn.
let picking: Set<number> | undefined;
let pickShown = 30;
let shown: string | undefined;

const input = el<HTMLInputElement>("link");
const ui = shell<Job>({
  words: t,
  home,
  job: jobView,
  heading: headingOf,
  handed: (address) => {
    input.value = address;
    find(address);
  },
  renewed: offer,
  drawn: (view, running) => {
    el("ask").hidden = view !== "home" && view !== "job";
    input.disabled = running;
    el<HTMLButtonElement>("page").disabled = running;
  },
});

// --- the page or link asked about ------------------------------------------------------------------------------------------
const targetNow = (): Target | null => (found.kind === "target" ? found.target : found.kind === "short" ? (found.choices[shortPick] ?? null) : found.kind === "web" ? webTarget(withQuery && found.whole ? found.whole : found.link) : null);

function find(text: string): void {
  found = recognise(text);
  shortPick = 0;
  withQuery = false;
  choices = new Map();
  offer();
}
function ask(text: string): void {
  if (ui.running()) return;
  find(text);
  ui.home();
}
// What can be done with the page named, at the prices in force.
function offer(): void {
  offered += 1;
  prices = {};
  priced = false;
  const target = targetNow();
  if (!target) return;
  const mine = offered;
  const wanted = actionsOf(target).flatMap((action) => [...action.lists.map((each) => each.list), action.replies?.list, action.opens?.capability, action.transcript].filter((each): each is string => Boolean(each)));
  // Not for every letter of a link being typed.
  setTimeout(async () => {
    if (mine !== offered) return;
    const read = await ui.open.prices(wanted);
    if (mine !== offered) return;
    prices = read;
    priced = true;
    if (ui.view() === "home") ui.draw();
  }, 150);
}

const SIZES = [20, 50, 100, 200, 500, 1_000, 2_000, 5_000];
const sizesOf = ({ most = Infinity }: Action): number[] => SIZES.filter((size) => size <= most);
function choiceOf(action: Action, index: number): Choice {
  const kept = choices.get(index);
  if (kept) return kept;
  const choice: Choice = { ...(action.tab === null ? {} : { list: action.lists[action.tab ?? 0]! }), items: Math.min(100, sizesOf(action).at(-1)!), replies: false };
  // Within what the balance covers, where it covers less than a hundred.
  const { list } = choice;
  const { balance = Infinity } = login()?.account ?? {};
  if (list) while (choice.items > 20 && quoteOf(prices, action, { ...choice, list }).about > balance) choice.items = SIZES[SIZES.indexOf(choice.items) - 1]!;
  choices.set(index, choice);
  return choice;
}

function home(): Child[] {
  const target = targetNow();
  if (found.kind === "none") {
    const trouble = found.why === "not_link" ? t.notLink : found.why === "private" ? t.privatePage : found.why === "cut" ? t.cutLink : "";
    return [ui.notice() ?? (trouble ? h("div", { class: "note" }, trouble) : null), h("section", { class: "empty" }, h("h2", null, t.emptyTitle), h("p", { class: "mut" }, t.emptyText), h("ul", { class: "can" }, ...t.can.map((each) => h("li", null, each)))), ui.recent()];
  }
  const head = (name: string, address: string): HTMLElement => h("div", { class: "what" }, h("h2", null, name), h("span", { class: "link" }, address.replace(/^https:\/\/(www\.)?/, "")));
  if (found.kind === "hint") return [head(found.platform.name[lang], ""), h("div", { class: "note" }, found.say?.[lang] ?? t.unknownPage), ui.recent()];
  if (!target) return [head(found.kind === "short" ? found.platform.name[lang] : "", ""), h("div", { class: "note" }, t.shortNote), ui.recent()];
  const web = found.kind === "web";
  const whole = found.kind === "web" ? found.whole : undefined;
  const seg =
    found.kind === "short"
      ? h("section", { class: "card" }, h("p", { class: "small mut" }, t.shortAsk), h("div", { class: "seg" }, ...found.choices.map((choice, index) => h("button", { pressed: index === shortPick, on: click(() => ((shortPick = index), (choices = new Map()), offer(), ui.draw()))! }, t.kinds[choice.page.is]))), h("p", { class: "small mut" }, t.shortNote))
      : null;
  return [
    head(web ? target.platform.name[lang] : t.is(target.platform.name[lang], t.kinds[target.page.is]), target.params.query ? t.searched(target.params.query) : target.link),
    seg,
    web ? h("p", { class: "small mut" }, t.notThisPlatform) : null,
    whole ? h("label", { class: "check" }, h("input", { type: "checkbox", checked: withQuery, on: { change: () => ((withQuery = !withQuery), offer(), ui.draw()) } }), h("span", null, t.keepQuery, h("small", null, whole))) : null,
    ui.notice(),
    ...actionsOf(target).map((action, index) => actionCard(target, action, index)),
    ui.recent(),
  ];
}

const platformName = (now: Job): string => (PLATFORMS.find((each) => each.id === now.platform) ?? WEB).name[lang];
const jobName = (kind: Job["kind"], page: string, ofAuthor?: boolean): string => (kind === "posts" ? (ofAuthor ? t.jobOfAuthor : (t.jobOfPosts[page as keyof typeof t.jobOfPosts] ?? t.job.posts)) : t.job[kind]);

function actionCard(target: Target, action: Action, index: number): HTMLElement {
  const choice = choiceOf(action, index);
  const { list } = choice;
  const again = (): void => ui.draw();
  const listed = action.kind !== "transcript" && action.kind !== "text";
  const quote = list && quoteOf(prices, action, { ...choice, list });
  const paused = [list?.list, action.opens?.capability].some((id) => id && prices[id]?.paused);
  const minute = list ? (prices[list.list] ?? entry(list.list).price).minute : 0;
  const about = action.kind === "text" && target.platform.id === "web" ? t.about.textWeb : action.fans ? t.about.searchFans : (action.kind === "posts" || action.kind === "search") && action.transcript ? t.about[`${action.kind}Text`] : t.about[action.kind];
  const cost = !quote ? t.chooseFirst : paused ? t.paused : !priced ? t.checking : action.kind === "transcript" && minute > 0 ? t.costMinute(money(quote.about), money(quote.most), money(minute)) : t.cost(money(quote.about), money(quote.most));
  // Without an account, the first of them are free on the site: its page opens with the link filled in.
  const free = login() ? undefined : list && entry(list.list).free;
  const freeAt = free?.at[lang];
  const options: Child[] = [];
  if (action.lists.length > 1)
    options.push(
      h("label", null, action.kind === "search" && action.lists.some((each) => each.with?.sort) ? t.order : t.which, h("select", { on: { change: (event) => ((choice.list = action.lists[Number((event.target as HTMLSelectElement).value)]!), again()) } }, ...(list ? [] : [h("option", { value: "", selected: true, disabled: true }, t.choose)]), ...action.lists.map((each, at) => h("option", { value: String(at), selected: each === list }, each.name?.[lang] ?? "")))),
    );
  if (listed) options.push(h("label", null, t.howMany, h("select", { on: { change: (event) => ((choice.items = Number((event.target as HTMLSelectElement).value)), again()) } }, ...sizesOf(action).map((size) => h("option", { value: String(size), selected: size === choice.items }, t.items(size))))));
  if (action.replies) options.push(h("label", null, h("input", { type: "checkbox", checked: choice.replies, on: { change: (event) => ((choice.replies = (event.target as HTMLInputElement).checked), again()) } }), t.withReplies));
  if (action.nested) options.push(h("span", { class: "mut" }, t.nested));
  if (action.first && choice.replies) options.push(h("span", { class: "mut" }, t.firstReplies));
  if (action.say) options.push(h("span", { class: "mut" }, action.say[lang]));
  // Where a store's reviews are of one country, which.
  const place = list ? paramsFor(list.list, target.params, list.with) : {};
  if (place.region) options.push(h("span", { class: "mut" }, t.place(place.region.toUpperCase(), place.lang)));
  return h(
    "section",
    { class: "card" },
    h("div", { class: "head" }, h("h3", null, jobName(action.kind, target.page.is, action.ofAuthor)), h("p", null, about)),
    free && freeAt ? h("div", { class: "go free" }, h("span", { class: "cost" }, h("b", null, t.freeFirst(free.items)), t.freeWhere), button(t.freeStart, () => browser.tabs.create({ url: `${site(freeAt)}&url=${encodeURIComponent(target.link)}` }))) : null,
    options.length > 0 && h("div", { class: "opts" }, ...options),
    h("div", { class: "go" }, h("span", { class: "cost" }, cost), button(t.start, () => begin(target, action, choice), { disabled: paused || !list || !priced || starting, ...(freeAt ? { class: "btn line" } : {}) })),
  );
}

// --- starting and running ------------------------------------------------------------------------------------------------------
const priceNow = (id: string): number => (prices[id] ?? entry(id).price).call;
async function begin(target: Target, action: Action, choice: Choice): Promise<void> {
  if (ui.running() || starting || !choice.list || !priced) return;
  // Everything the person sees is taken down before anything is waited for.
  const { list, items, replies } = choice;
  const quote = quoteOf(prices, action, { list, items, replies });
  const { opens } = action;
  const mine = offered;
  const with_ = prices;
  const capability = list.list;
  const takesWords = action.transcript && !list.noWords;
  starting = true;
  ui.say("");
  ui.draw();
  const least = (opens ? priceNow(opens.capability) : 0) + (action.kind === "transcript" ? transcriptQuote(prices, capability).most : listQuote(prices, capability, 1).about);
  const signed = await ui.allowed(least, [capability, ...(opens ? [opens.capability] : []), ...(replies && action.replies ? [action.replies.list] : [])]);
  starting = false;
  // Another link, another choice or another account came meanwhile: that is another job.
  if (!signed || mine !== offered || ui.view() !== "home" || choice.list !== list || choice.items !== items || choice.replies !== replies) return ui.draw();
  await go({
    ...blank(signed),
    kind: action.kind,
    platform: target.platform.id,
    page: target.page.is,
    link: target.link,
    ...(action.kind === "search" ? { title: [target.params.query, list === action.lists[0] ? "" : list.name?.[lang]].filter(Boolean).join(" · ") } : {}),
    capability,
    params: opens ? {} : paramsFor(capability, target.params, list.with),
    ...(opens ? { opens: { capability: opens.capability, read: opens.read, params: paramsFor(opens.capability, target.params), into: paramsFor(capability, {}, list.with) } } : {}),
    want: items,
    most: quote.most,
    prices: with_,
    ...(action.replies && replies ? { replies: { capability: action.replies.list, by: action.replies.by, ...(opens ? {} : { postId: target.params.id ?? target.params.url ?? "" }) } } : {}),
    ...(takesWords ? { transcript: action.transcript!, ...(list.videos ? { videos: true as const } : {}) } : {}),
    ...(action.kind === "transcript" ? { clips: [{ post: { url: target.link }, state: "waiting", most: quote.most }] } : {}),
  });
}
const blank = (mine: Login): Pick<Job, "id" | "owner" | "startedAt" | "state" | "count" | "spent" | "open" | "rows" | "replyRows" | "threads" | "clips"> => ({ id: crypto.randomUUID(), owner: mine.account!.keyId, startedAt: Date.now(), state: "running", count: 0, spent: { list: 0, calls: 0 }, open: [], rows: [], replyRows: [], threads: {}, clips: [] });

const go = (job: Job): Promise<void> => ui.go(job, run);

const stageOf = (now: Job): string => {
  if (now.opens) return t.running.open;
  if (now.kind === "transcripts") return t.running.transcripts;
  if (now.kind === "text") return t.running.text;
  if (now.kind === "transcript") return now.clips[0]?.job ? t.running.long : t.running.transcript;
  return now.ended !== undefined && now.replies ? t.running.replies : t.running.list;
};

function jobView(now: Job): Child[] {
  if (shown !== now.id) [shown, picking, pickShown] = [now.id, undefined, 30];
  const platform = platformName(now);
  const head = h("div", { class: "what" }, h("h2", null, `${platform} · ${jobName(now.kind, now.page, false)}`), h("span", { class: "link" }, now.title ?? ""));
  const spent = spentOf(now);
  if (now.state === "running") {
    const counted = now.kind === "transcripts" ? { at: now.clips.filter((clip) => clip.state !== "waiting").length, of: now.clips.length } : now.kind === "transcript" || now.kind === "text" || now.opens ? null : now.ended !== undefined ? { at: Object.values(now.threads).filter((thread) => thread.end).length, of: now.rows.filter((row) => (row.metrics?.comments ?? 0) > 0).length } : { at: now.count, of: now.want };
    const bar = h("div", { class: `bar${counted ? "" : " open"}` }, h("i", null));
    if (counted) (bar.firstElementChild as HTMLElement).style.width = `${Math.min(100, Math.round((counted.at / Math.max(1, counted.of)) * 100))}%`;
    const amount = now.kind === "transcripts" ? t.clipsDone(counted!.at, counted!.of) : now.kind === "transcript" || now.kind === "text" ? "" : `${t.got(now.count)}${now.replyRows.length > 0 ? t.gotReplies(now.replyRows.length) : ""}`;
    return [head, h("section", { class: "card", id: "running" }, h("h3", null, ui.stopping() ? t.stopping : stageOf(now)), bar, h("div", { class: "pair" }, h("span", null, amount), h("span", null, t.spentNow(money(spent)))), h("p", { class: "small mut" }, t.keepOpen), button(t.stop, ui.stop, { class: "btn line wide", disabled: ui.stopping() }))];
  }
  const asked = askedFor(now);
  if (asked && !now.stopped && !now.failure) {
    const { minutes, cost, count } = asked;
    const total = now.most + now.clips.reduce((sum, clip) => sum + Math.max(0, (clip.ask ?? 0) - clip.most), 0);
    const settle = (yes: boolean) => (): unknown => (answer(now, yes), yes ? go(now) : now.kind === "transcript" ? ui.home() : (void keepJob(now).catch(() => undefined), ui.draw()));
    return [head, h("section", { class: "card" }, h("h3", null, t.confirmTitle), h("p", { class: "mut" }, now.kind === "transcript" ? t.confirmText(minutes, money(cost)) : t.confirmMany(count, money(cost), money(total))), h("div", { class: "actions" }, button(t.confirmYes(money(cost)), settle(true), { class: "btn first" }), button(t.confirmNo, settle(false), { class: "btn line first" })))];
  }
  const { failure } = now;
  const got = gotOf(now);
  const short = shortOf(now);
  const pending = sayPending(t, now);
  const trouble = failure ? h("div", { class: "note" }, say(failure), failure.request_id && !failure.why && !["network", "insufficient_balance", "unauthorized"].includes(failure.code) ? h("small", null, t.errorId(failure.request_id)) : null) : null;
  const total = now.kind === "transcripts" ? t.totalClips(got, now.clips.length) : now.replyRows.length > 0 ? t.totalReplies(now.rows.length, now.replyRows.length) : now.kind === "transcript" || now.kind === "text" ? "" : got > 0 ? t.total(got) : "";
  // Nothing there at all is one thing; nothing come back of what is there, or was paid for, another.
  const empty = got === 0 && now.state === "done" && !failure && !short;
  const title = empty ? t.none : now.stopped ? t.halted : got === 0 ? t.missed : short || now.state !== "done" ? t.half : t.done;
  const wallet = ["insufficient_balance", "key_budget_exceeded"].includes(failure?.code ?? "") ? h("div", { class: "links" }, h("a", { href: site(consoleUrl("billing", lang)) }, t.topUp), h("a", { href: site(consoleUrl("keys", lang)) }, t.keyLimit)) : null;
  const single = now.kind === "transcript" || now.kind === "text";
  const { account } = login() ?? {};
  // Kept to the viral ones, there may be none.
  const files = got > 0 && (!now.low || weighed(now).length > 0);
  return [
    head,
    ui.notice(),
    h(
      "section",
      { class: "card" },
      h("div", { class: "facts" }, h("span", null, title), total ? h("b", null, total) : null, h("span", null, `${sayBill(t, now)}${account ? `${lang === "zh" ? "，" : ". "}${t.balance(cents(account.balance))}` : ""}`)),
      empty ? h("p", { class: "mut" }, t.noneText) : null,
      trouble,
      pending ? h("div", { class: "note" }, pending, now.state === "done" ? h("a", { href: site(consoleUrl("calls", lang)) }, t.usage) : null) : null,
      short && (got > 0 || short.missing > 0 || pending) ? h("div", { class: "note" }, ...sayShort(lang, short, now).map((line) => h("div", null, line))) : null,
      searchedOut(now) ? h("p", { class: "small mut" }, saySearchedOut(lang, now)) : null,
      wallet,
      now.state === "paused" ? button(failure && got === 0 ? t.again : t.goOn, () => go(now), { class: `btn wide${got > 0 ? " line" : ""}` }) : null,
      lowView(now),
      files ? h("div", { class: "actions" }, ...(single ? [] : [button(t.excel, () => save(now, "xlsx"), { class: "btn first" }), button(t.csv, () => save(now, "csv"), { class: "btn line" })]), button(t.markdown, () => save(now, "md"), { class: single ? "btn first" : "btn line" }), single ? null : tableButton(now), copyButton(now, single)) : null,
      files && !single ? h("p", { class: "small mut" }, t.tableNote) : null,
      files && usualBy(now) ? h("p", { class: "small mut" }, ...sayWeighed(lang, now)) : null,
    ),
    files ? (single ? prose(now) : now.transcript && now.kind !== "transcripts" ? pickView(now) : previewOf(now)) : null,
    button(t.another, ui.home, { class: "text plain" }),
  ];
}
// Of a search's results, only what went viral from a small account: three limits, each to be changed.
function lowView(now: Job): HTMLElement | null {
  const by = fansBy(now);
  if (!by) return null;
  const usual = limitsFor(by, lang);
  const limits = now.low ?? now.limits ?? usual;
  const keep = (low: Limits | undefined, last: Limits): void => {
    if (low) now.low = low;
    else delete now.low;
    now.limits = last;
    void keepJob(now).catch(() => undefined);
    ui.draw();
  };
  const box = (name: keyof Limits, label: string, unit = ""): HTMLElement =>
    h("label", null, label, h("input", { type: "text", inputMode: "decimal", value: String(limits[name]), on: { change: (event) => {
      const text = (event.target as HTMLInputElement).value.replace(/[,，\s]/g, "");
      const set = { ...limits, [name]: /^\d+(\.\d+)?$/.test(text) ? Number(text) : usual[name] };
      keep(set, set);
    } } }), unit);
  return h(
    "div",
    { class: "opts low" },
    h("label", null, h("input", { type: "checkbox", checked: now.low !== undefined, on: { change: () => keep(now.low ? undefined : limits, limits) } }), t.low),
    ...(now.low ? [box("fans", t.lowFans), box("reach", t.lowReach(t.by[by])), box("times", t.lowTimes(t.by[by]), t.lowUnit), h("b", null, t.lowCount(weighed(now).length, now.rows.length))] : []),
  );
}
// What was worked out of a post, in a word: how it compares with its author's followers, or with the account's others.
const weightOf = (row: Item): string | null => {
  const usual = row.usual?.likes ?? row.usual?.views;
  return typeof row.fans === "number" ? t.overFans(row.fans, row.over?.likes ?? row.over?.views ?? null) : typeof usual === "number" ? t.overUsual(usual) : null;
};
const prose = (now: Job): HTMLElement => h("div", { class: "prose", label: t.preview }, bodyOf(now, lang, headingOf(now)).slice(0, 6_000));
function previewOf(now: Job): HTMLElement {
  const rows = rowsOf(now, lang, say);
  const line = (row: Item): Child[] => {
    const facts = [row.kind, row.author?.name ?? row.author?.username, typeof row.rating === "number" ? `${row.rating}/5` : null, when(row.published_at), typeof row.metrics?.likes === "number" ? `${lang === "zh" ? "赞" : "Likes"} ${row.metrics.likes.toLocaleString("en-US")}` : null, weightOf(row)];
    return [h("span", { class: "clip" }, now.kind === "transcripts" ? titleOf(row) || t.untitled : String(row.title || row.text || t.untitled)), h("small", null, now.kind === "transcripts" ? (row.said ?? String(row.words ?? "").slice(0, 60)) : facts.filter(Boolean).join(" · "))];
  };
  return h("section", { class: "card" }, h("ul", { class: "list" }, ...rows.slice(0, 5).map((row) => h("li", null, ...line(row)))), rows.length > 5 ? h("p", { class: "small mut" }, t.more(rows.length - 5)) : null);
}

// --- from the works to their words: which videos, and at what most -----------------------------------------------------------
function pickView(now: Job): HTMLElement {
  const videos = weighed(now).map(({ row, at }) => ({ row, index: at })).filter(({ row }) => row.type === "video" || (!row.type && now.videos === true));
  if (videos.length === 0) return previewOf(now);
  picking ??= new Set();
  const chosen = picking;
  const most = (row: Item): number => transcriptQuote(now.prices, now.transcript!, row.ext?.duration).most;
  const total = videos.filter(({ index }) => chosen.has(index)).reduce((sum, { row }) => sum + most(row), 0);
  const all = videos.every(({ index }) => chosen.has(index));
  return h(
    "section",
    { class: "card" },
    h("div", { class: "row" }, h("h3", null, t.pick), button(all ? t.pickNone : t.pickAll, () => (all ? chosen.clear() : videos.forEach(({ index }) => chosen.add(index)), ui.draw()), { class: "text" })),
    h("p", { class: "small mut" }, t.pickNote),
    h("div", { class: "go" }, h("span", { class: "cost" }, `${t.picked(chosen.size)}${chosen.size > 0 ? `${lang === "zh" ? "，" : ", "}${lang === "zh" ? "最多" : "at most"} ${money(total)}` : ""}`), button(t.transcribe, () => transcribeAll(now, videos.filter(({ index }) => chosen.has(index)).map(({ row }) => ({ row, most: most(row) }))), { disabled: chosen.size === 0 })),
    h(
      "ul",
      { class: "list pick" },
      ...videos.slice(0, pickShown).map(({ row, index }) => {
        const facts = [when(row.published_at), typeof row.ext?.duration === "number" ? clock(row.ext.duration) : null, typeof row.metrics?.likes === "number" ? `${lang === "zh" ? "赞" : "Likes"} ${row.metrics.likes.toLocaleString("en-US")}` : typeof row.metrics?.views === "number" ? `${lang === "zh" ? "播放" : "Views"} ${row.metrics.views.toLocaleString("en-US")}` : null, weightOf(row), money(most(row))];
        return h("li", null, h("label", null, h("input", { type: "checkbox", checked: chosen.has(index), on: { change: () => (chosen.has(index) ? chosen.delete(index) : chosen.add(index), ui.draw()) } }), h("span", null, h("span", { class: "clip" }, titleOf(row) || t.untitled), h("small", null, facts.filter(Boolean).join(" · ")))));
      }),
    ),
    videos.length > pickShown ? button(t.showMore(Math.min(100, videos.length - pickShown)), () => ((pickShown += 100), ui.draw()), { class: "text" }) : null,
  );
}
async function transcribeAll(from: Job, posts: { row: Item; most: number }[]): Promise<void> {
  if (ui.running() || starting) return;
  const capability = from.transcript!;
  starting = true;
  const signed = await ui.allowed(transcriptQuote(from.prices, capability).most, [capability]);
  starting = false;
  // Another account came, or another job was opened, meanwhile.
  if (!signed || ui.view() !== "job" || shown !== from.id) return ui.draw();
  await go({
    ...blank(signed),
    kind: "transcripts",
    platform: from.platform,
    page: from.page,
    link: from.link,
    ...(from.title ? { title: from.title } : {}),
    capability,
    params: {},
    want: posts.length,
    most: posts.reduce((sum, { most }) => sum + most, 0),
    prices: from.prices,
    clips: posts.map(({ row, most }) => ({ post: { id: row.id, url: row.url, title: row.title, text: row.text, published_at: row.published_at, author: row.author, metrics: row.metrics, ext: { duration: row.ext?.duration } }, state: "waiting", most })),
  });
}

// --- the files -------------------------------------------------------------------------------------------------------------------
function headingOf(now: Job): string {
  return [platformName(now), jobName(now.kind, now.page), now.title, now.low && t.lowName].filter(Boolean).join(" · ");
}
async function save(now: Job, form: "xlsx" | "csv" | "md"): Promise<void> {
  const heading = headingOf(now);
  const content = form === "md" ? markdownOf(now, lang, heading, say) : form === "csv" ? csvOf(sheetOf(now, lang, say)) : await xlsxOf(sheetOf(now, lang, say), aboutOf(now, lang, heading), lang === "zh" ? ["数据", "说明"] : ["Data", "About"], lang === "zh" ? "续" : "part");
  const type = { xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", csv: "text/csv;charset=utf-8", md: "text/markdown;charset=utf-8" }[form];
  const id = now.title || /([\w-]{6,})\/?(?:\?.*)?$/.exec(now.link)?.[1];
  download(content, type, `${fileName([platformName(now).replace(/[（(].*$/, ""), jobName(now.kind, now.page), id, now.low && t.lowName])}.${form}`);
}

// As much of it as an AI takes in one message, then what to ask of it.
const COPY_MOST = 100_000;
function copyButton(now: Job, single: boolean): HTMLButtonElement {
  const made: HTMLButtonElement = button(t.copy, async () => {
    const heading = headingOf(now);
    let text = markdownOf(now, lang, heading, say);
    let said = t.copied;
    if (text.length > COPY_MOST && !["text", "transcript", "transcripts"].includes(now.kind)) {
      const sheet = sheetOf(now, lang, say);
      const count = Math.max(1, Math.floor((sheet.rows.length * COPY_MOST) / text.length));
      text = `# ${heading}\n\n${tableOf({ ...sheet, rows: sheet.rows.slice(0, count) })}\n`;
      said = t.copiedPart(count);
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${t.prompt[now.low ? "low" : usualBy(now) ? "usual" : now.kind]}\n`);
    } catch {
      said = t.copyFailed;
    }
    flash(made, said, t.copy);
  }, { class: `btn line${single ? " first" : ""}` });
  return made;
}
// The whole table, for a spreadsheet to paste: only onto the clipboard, no other service is spoken to.
function tableButton(now: Job): HTMLButtonElement {
  const made: HTMLButtonElement = button(t.copyTable, async () => {
    const sheet = forPaste(sheetOf(now, lang, say));
    const forms = { "text/plain": tsvOf(sheet), "text/html": htmlOf(sheet, lang === "zh" ? "续" : "part") };
    try {
      await navigator.clipboard.write([new ClipboardItem(Object.fromEntries(Object.entries(forms).map(([type, text]) => [type, new Blob([text], { type })])))]);
      flash(made, t.tableCopied(sheet.rows.length), t.copyTable);
    } catch {
      flash(made, t.copyFailed, t.copyTable);
    }
  }, { class: "btn line" });
  return made;
}

// --- the top, which stays where it is ----------------------------------------------------------------------------------------------
el("link-label").textContent = t.linkLabel;
input.placeholder = t.linkHint;
el("page").textContent = t.usePage;
el("page").addEventListener("click", async () => {
  if (await ui.readPage()) return;
  found = { kind: "none", why: "empty" };
  ui.home();
  ui.say(t.noPage);
  ui.draw();
});
el("ask").addEventListener("submit", (event) => (event.preventDefault(), ask(input.value)));
// At once: what is offered is never of a link that is no longer the one above it.
input.addEventListener("input", () => ask(input.value));
input.addEventListener("focus", () => input.select());
void ui.start();
