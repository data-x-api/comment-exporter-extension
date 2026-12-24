// The panel: the link, what can be done with it and at what cost, the job while it runs, and its files. One screen at
// a time, drawn anew from the state below whenever it changes. One window at a time: the panel of another one holds
// back until this one is closed (start).
import { consoleUrl, legalUrl, SITE_ORIGIN } from "@dataxapi/definitions/urls";
import { Api, ApiError, SOURCE, type ApiErrorBody, type Item, type Link } from "./api.js";
import { browser, clickKey, type Click } from "./browser.js";
import { entry, money } from "./catalog.js";
import { aboutOf, bodyOf, clock, csvOf, fileName, htmlOf, markdownOf, rowsOf, sheetOf, tableOf, tsvOf, when, xlsxOf, type Lang } from "./files.js";
import { approved, askLink, drop, login, refresh, resume, signIn, signOut, type Login } from "./login.js";
import { actionsOf, listQuote, paramsFor, quoteOf, transcriptQuote, type Action, type Prices } from "./plan.js";
import { PLATFORMS, WEB, type PostList } from "./platforms.js";
import { recognise, webTarget, type Recognised, type Target } from "./recognise.js";
import { answer, askedFor, gotOf, run, searchedOut, shortOf, spentOf, titleOf, type Job } from "./run.js";
import { forgetAgreed, forgetJob, hasAgreed, keepAgreed, keepJob, keptJobs, keptKey } from "./store.js";
import { sayBill, sayError, sayPending, saySearchedOut, sayShort, TEXT } from "./text.js";

const lang: Lang = browser.i18n.getUILanguage().toLowerCase().startsWith("zh") ? "zh" : "en";
const t = TEXT[lang];
document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
const site = (path: string): string => `${SITE_ORIGIN}${path}?ref=${SOURCE}`;
const say = (error: ApiErrorBody | { code: string }): string => sayError(lang, error);

// --- the state ---------------------------------------------------------------------------------------------------------
interface Choice {
  // Absent where the page's tab is none of the lists: the person says which.
  list?: PostList;
  items: number;
  replies: boolean;
}
// What needs no key: the prices, and signing in.
const open = new Api();
// "busy" while the panel of another window is open. "consent" until the person has agreed to what is used: before
// that no address is read and nothing is sent.
let view: "busy" | "consent" | "home" | "signin" | "account" | "job" = "busy";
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
let job: Job | undefined;
let stop = { asked: false };
let running = false;
// Between the press and the run: no second press counts.
let starting = false;
let picking: Set<number> | undefined;
let pickShown = 30;
let recent: Job[] = [];
let link: (Link & { until: number; url: string }) | undefined;
let notice = "";
// Where what the notice says can be put right.
let remedy: { of: string; page: "billing" | "keys" } | undefined;
let windowId = -1;

// --- making elements -----------------------------------------------------------------------------------------------------
type Child = Node | string | null | undefined | false;
type Props = { class?: string; type?: string; value?: string; checked?: boolean; disabled?: boolean; selected?: boolean; href?: string; pressed?: boolean; label?: string; hint?: string; open?: boolean; id?: string; on?: { [event: string]: (event: Event) => void } };
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  const { on = {}, pressed, label, hint, href, class: name, ...rest } = props ?? {};
  Object.assign(node, rest);
  if (name) node.className = name;
  if (tag === "button" && !rest.type) (node as HTMLButtonElement).type = "button";
  if (pressed !== undefined) node.setAttribute("aria-pressed", String(pressed));
  if (label) node.setAttribute("aria-label", label);
  if (hint) node.setAttribute("placeholder", hint);
  if (href) Object.assign(node, { href, target: "_blank", rel: "noopener" });
  for (const [event, listener] of Object.entries(on)) node.addEventListener(event, listener);
  node.append(...children.filter((child): child is Node | string => child !== null && child !== undefined && child !== false && child !== ""));
  return node;
}
// A balance to the cent, never said higher than it is.
const cents = (amount: number): string => money(Math.floor(amount / 10_000) * 10_000);
const click = (does: () => unknown): Props["on"] => ({ click: () => void does() });
const button = (text: string, does: () => unknown, props: Props = {}): HTMLButtonElement => h("button", { class: "btn", ...props, on: click(does)! }, text);
const el = <E extends HTMLElement>(id: string): E => document.getElementById(id) as E;
const main = el("main");
const input = el<HTMLInputElement>("link");

function draw(): void {
  const mine = login();
  const pill = el<HTMLButtonElement>("account");
  pill.hidden = view === "busy" || view === "consent" || (!mine && view === "signin");
  pill.textContent = !mine ? t.enter : mine.account ? t.balance(cents(mine.account.balance)) : t.account;
  el("ask").hidden = view !== "home" && view !== "job";
  input.disabled = running;
  el<HTMLButtonElement>("page").disabled = running;
  main.replaceChildren(...{ busy, consent, home, signin, account: accountView, job: jobView }[view]().filter((each): each is HTMLElement => Boolean(each)));
}

const busy = (): HTMLElement[] => [h("section", { class: "empty" }, h("h2", null, t.busyTitle), h("p", { class: "mut" }, t.busyText))];

// --- what is used, before anything is --------------------------------------------------------------------------------------
function consent(): HTMLElement[] {
  return [
    h("section", { class: "empty consent" }, h("h2", null, t.consentTitle), h("dl", null, ...t.consent.flatMap(([what, how]) => [h("dt", null, what), h("dd", null, how)]))),
    button(t.consentYes, agreeToUse, { class: "btn wide" }),
    h("p", { class: "small mut" }, t.consentMore, h("a", { href: site(legalUrl("privacy", lang)) }, t.privacy)),
  ];
}
async function agreeToUse(): Promise<void> {
  await keepAgreed();
  await enter();
  await readPage();
}
// The address is there only while the click on the toolbar still holds for this tab: the browser says nothing otherwise.
async function readPage(): Promise<boolean> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url || !/^https?:/.test(tab.url)) return false;
  clicked({ url: tab.url, at: Date.now() });
  return true;
}

// --- the page or link asked about ------------------------------------------------------------------------------------------
const targetNow = (): Target | null => (found.kind === "target" ? found.target : found.kind === "short" ? (found.choices[shortPick] ?? null) : found.kind === "web" ? webTarget(withQuery && found.whole ? found.whole : found.link) : null);

function ask(text: string): void {
  if (running) return;
  found = recognise(text);
  shortPick = 0;
  withQuery = false;
  view = "home";
  notice = "";
  choices = new Map();
  offer();
  draw();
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
    const read = await open.prices(wanted);
    if (mine !== offered) return;
    prices = read;
    priced = true;
    if (view === "home") draw();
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

function home(): (HTMLElement | null)[] {
  const target = targetNow();
  if (found.kind === "none") {
    const trouble = notice || (found.why === "not_link" ? t.notLink : found.why === "private" ? t.privatePage : found.why === "cut" ? t.cutLink : "");
    return [trouble ? noticeView(trouble) : null, h("section", { class: "empty" }, h("h2", null, t.emptyTitle), h("p", { class: "mut" }, t.emptyText), h("ul", { class: "can" }, ...t.can.map((each) => h("li", null, each)))), recentView()];
  }
  const head = (name: string, address: string): HTMLElement => h("div", { class: "what" }, h("h2", null, name), h("span", { class: "link" }, address.replace(/^https:\/\/(www\.)?/, "")));
  if (found.kind === "hint") return [head(found.platform.name[lang], ""), h("div", { class: "note" }, found.say?.[lang] ?? t.unknownPage), recentView()];
  if (!target) return [head(found.kind === "short" ? found.platform.name[lang] : "", ""), h("div", { class: "note" }, t.shortNote), recentView()];
  const web = found.kind === "web";
  const whole = found.kind === "web" ? found.whole : undefined;
  const seg =
    found.kind === "short"
      ? h("section", { class: "card" }, h("p", { class: "small mut" }, t.shortAsk), h("div", { class: "seg" }, ...found.choices.map((choice, index) => h("button", { pressed: index === shortPick, on: click(() => ((shortPick = index), (choices = new Map()), offer(), draw()))! }, t.kinds[choice.page.is]))), h("p", { class: "small mut" }, t.shortNote))
      : null;
  return [
    head(web ? target.platform.name[lang] : t.is(target.platform.name[lang], t.kinds[target.page.is]), target.params.query ? t.searched(target.params.query) : target.link),
    seg,
    web ? h("p", { class: "small mut" }, t.notThisPlatform) : null,
    whole ? h("label", { class: "check" }, h("input", { type: "checkbox", checked: withQuery, on: { change: () => ((withQuery = !withQuery), offer(), draw()) } }), h("span", null, t.keepQuery, h("small", null, whole))) : null,
    notice ? noticeView(notice) : null,
    ...actionsOf(target).map((action, index) => actionCard(target, action, index)),
    recentView(),
  ];
}

const noticeView = (text: string): HTMLElement => h("div", { class: "note" }, text, remedy?.of === text ? h("span", null, " ", h("a", { href: site(consoleUrl(remedy.page, lang)) }, remedy.page === "billing" ? t.topUp : t.keyLimit)) : null);
const platformName = (now: Job): string => (PLATFORMS.find((each) => each.id === now.platform) ?? WEB).name[lang];
const jobName = (kind: Job["kind"], page: string, ofAuthor?: boolean): string => (kind === "posts" ? (ofAuthor ? t.jobOfAuthor : (t.jobOfPosts[page as keyof typeof t.jobOfPosts] ?? t.job.posts)) : t.job[kind]);

function actionCard(target: Target, action: Action, index: number): HTMLElement {
  const choice = choiceOf(action, index);
  const { list } = choice;
  const again = (): void => draw();
  const listed = action.kind !== "transcript" && action.kind !== "text";
  const quote = list && quoteOf(prices, action, { ...choice, list });
  const paused = [list?.list, action.opens?.capability].some((id) => id && prices[id]?.paused);
  const minute = list ? (prices[list.list] ?? entry(list.list).price).minute : 0;
  const about = action.kind === "text" && target.platform.id === "web" ? t.about.textWeb : (action.kind === "posts" || action.kind === "search") && action.transcript ? t.about[`${action.kind}Text`] : t.about[action.kind];
  const cost = !quote ? t.chooseFirst : paused ? t.paused : !priced ? t.checking : action.kind === "transcript" && minute > 0 ? t.costMinute(money(quote.about), money(quote.most), money(minute)) : t.cost(money(quote.about), money(quote.most));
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
    options.length > 0 && h("div", { class: "opts" }, ...options),
    h("div", { class: "go" }, h("span", { class: "cost" }, cost), button(t.start, () => begin(target, action, choice), { disabled: paused || !list || !priced || starting })),
  );
}

// --- starting and running ------------------------------------------------------------------------------------------------------
const priceNow = (id: string): number => (prices[id] ?? entry(id).price).call;
// Whether the job can be paid for and may be run by this key; what stands in the way is said, and nothing is sent.
async function allowed(mine: Login, least: number, needs: readonly string[]): Promise<boolean> {
  if (!mine.account || mine.account.balance < least || (mine.account.budget !== null && mine.account.budget < least)) await look(mine);
  if (login() !== mine) return false;
  const { account } = mine;
  if (!account) notice = t.errors.network!;
  else if (needs.some((id) => account.scopes && !account.scopes.includes(id))) notice = t.errors.key_scope_denied!;
  else if (account.balance < least) notice = t.lowBalance(money(least), money(account.balance));
  else if (account.budget !== null && account.budget < least) notice = t.errors.key_budget_exceeded!;
  else return true;
  if (account) remedy = { of: notice, page: account.balance < least ? "billing" : "keys" };
  return false;
}
async function begin(target: Target, action: Action, choice: Choice): Promise<void> {
  const signed = login();
  if (!signed) {
    view = "signin";
    return draw();
  }
  if (running || starting || !choice.list || !priced) return;
  // Everything the person sees is taken down before anything is waited for.
  const { list, items, replies } = choice;
  const quote = quoteOf(prices, action, { list, items, replies });
  const { opens } = action;
  const mine = offered;
  const with_ = prices;
  const capability = list.list;
  const takesWords = action.transcript && !list.noWords;
  starting = true;
  notice = "";
  draw();
  const least = (opens ? priceNow(opens.capability) : 0) + (action.kind === "transcript" ? transcriptQuote(prices, capability).most : listQuote(prices, capability, 1).about);
  const ok = await allowed(signed, least, [capability, ...(opens ? [opens.capability] : []), ...(replies && action.replies ? [action.replies.list] : [])]);
  starting = false;
  // Another link, another choice or another account came meanwhile: that is another job.
  if (!ok || login() !== signed || mine !== offered || view !== "home" || choice.list !== list || choice.items !== items || choice.replies !== replies) return draw();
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

async function go(which: Job): Promise<void> {
  const mine = login();
  if (running || !mine) return;
  running = true;
  stop = { asked: false };
  picking = undefined;
  notice = "";
  view = "job";
  job = which;
  await run(which, { login: mine, stop, save: keepJob, show: () => void (view === "job" && job === which && draw()) });
  running = false;
  // Signed out while it ran: what it paid for is kept for that account, and is not to be seen by the next.
  if (login() !== mine) return;
  if (which.failure?.code === "unauthorized") return leaveKey(t.errors.unauthorized!);
  await look(mine);
  draw();
}

const stageOf = (now: Job): string => {
  if (now.opens) return t.running.open;
  if (now.kind === "transcripts") return t.running.transcripts;
  if (now.kind === "text") return t.running.text;
  if (now.kind === "transcript") return now.clips[0]?.job ? t.running.long : t.running.transcript;
  return now.ended !== undefined && now.replies ? t.running.replies : t.running.list;
};

function jobView(): (HTMLElement | null)[] {
  if (!job) return home();
  const now = job;
  const platform = platformName(now);
  const head = h("div", { class: "what" }, h("h2", null, `${platform} · ${jobName(now.kind, now.page, false)}`), h("span", { class: "link" }, now.title ?? ""));
  const spent = spentOf(now);
  if (now.state === "running") {
    const counted = now.kind === "transcripts" ? { at: now.clips.filter((clip) => clip.state !== "waiting").length, of: now.clips.length } : now.kind === "transcript" || now.kind === "text" || now.opens ? null : now.ended !== undefined ? { at: Object.values(now.threads).filter((thread) => thread.end).length, of: now.rows.filter((row) => (row.metrics?.comments ?? 0) > 0).length } : { at: now.count, of: now.want };
    const bar = h("div", { class: `bar${counted ? "" : " open"}` }, h("i", null));
    if (counted) (bar.firstElementChild as HTMLElement).style.width = `${Math.min(100, Math.round((counted.at / Math.max(1, counted.of)) * 100))}%`;
    const amount = now.kind === "transcripts" ? t.clipsDone(counted!.at, counted!.of) : now.kind === "transcript" || now.kind === "text" ? "" : `${t.got(now.count)}${now.replyRows.length > 0 ? t.gotReplies(now.replyRows.length) : ""}`;
    return [head, h("section", { class: "card", id: "running" }, h("h3", null, stop.asked ? t.stopping : stageOf(now)), bar, h("div", { class: "pair" }, h("span", null, amount), h("span", null, t.spentNow(money(spent)))), h("p", { class: "small mut" }, t.keepOpen), button(t.stop, () => ((stop.asked = true), draw()), { class: "btn line wide", disabled: stop.asked }))];
  }
  const asked = askedFor(now);
  if (asked && !now.stopped && !now.failure) {
    const { minutes, cost, count } = asked;
    const total = now.most + now.clips.reduce((sum, clip) => sum + Math.max(0, (clip.ask ?? 0) - clip.most), 0);
    const settle = (yes: boolean) => (): unknown => (answer(now, yes), yes ? go(now) : now.kind === "transcript" ? leave() : (void keepJob(now).catch(() => undefined), draw()));
    return [head, h("section", { class: "card" }, h("h3", null, t.confirmTitle), h("p", { class: "mut" }, now.kind === "transcript" ? t.confirmText(minutes, money(cost)) : t.confirmMany(count, money(cost), money(total))), h("div", { class: "actions" }, button(t.confirmYes(money(cost)), settle(true), { class: "btn first" }), button(t.confirmNo, settle(false), { class: "btn line first" })))];
  }
  const { failure } = now;
  const got = gotOf(now);
  const short = shortOf(now);
  const pending = sayPending(lang, now);
  const trouble = failure ? h("div", { class: "note" }, say(failure), failure.request_id && !failure.why && !["network", "insufficient_balance", "unauthorized"].includes(failure.code) ? h("small", null, t.errorId(failure.request_id)) : null) : null;
  const total = now.kind === "transcripts" ? t.totalClips(got, now.clips.length) : now.replyRows.length > 0 ? t.totalReplies(now.rows.length, now.replyRows.length) : now.kind === "transcript" || now.kind === "text" ? "" : got > 0 ? t.total(got) : "";
  // Nothing there at all is one thing; nothing come back of what is there, or was paid for, another.
  const empty = got === 0 && now.state === "done" && !failure && !short;
  const title = empty ? t.none : now.stopped ? t.halted : got === 0 ? t.missed : short || now.state !== "done" ? t.half : t.done;
  const wallet = ["insufficient_balance", "key_budget_exceeded"].includes(failure?.code ?? "") ? h("div", { class: "links" }, h("a", { href: site(consoleUrl("billing", lang)) }, t.topUp), h("a", { href: site(consoleUrl("keys", lang)) }, t.keyLimit)) : null;
  const single = now.kind === "transcript" || now.kind === "text";
  const { account } = login() ?? {};
  return [
    head,
    notice ? noticeView(notice) : null,
    h(
      "section",
      { class: "card" },
      h("div", { class: "facts" }, h("span", null, title), total ? h("b", null, total) : null, h("span", null, `${sayBill(lang, now)}${account ? `${lang === "zh" ? "，" : ". "}${t.balance(cents(account.balance))}` : ""}`)),
      empty ? h("p", { class: "mut" }, t.noneText) : null,
      trouble,
      pending ? h("div", { class: "note" }, pending, now.state === "done" ? h("a", { href: site(consoleUrl("calls", lang)) }, t.usage) : null) : null,
      short && (got > 0 || short.missing > 0 || pending) ? h("div", { class: "note" }, ...sayShort(lang, short, now).map((line) => h("div", null, line))) : null,
      searchedOut(now) ? h("p", { class: "small mut" }, saySearchedOut(lang, now)) : null,
      wallet,
      now.state === "paused" ? button(failure && got === 0 ? t.again : t.goOn, () => go(now), { class: `btn wide${got > 0 ? " line" : ""}` }) : null,
      got > 0 ? h("div", { class: "actions" }, ...(single ? [] : [button(t.excel, () => save(now, "xlsx"), { class: "btn first" }), button(t.csv, () => save(now, "csv"), { class: "btn line" })]), button(t.markdown, () => save(now, "md"), { class: single ? "btn first" : "btn line" }), single ? null : tableButton(now), copyButton(now, single)) : null,
      got > 0 && !single ? h("p", { class: "small mut" }, t.tableNote) : null,
    ),
    got > 0 ? (single ? prose(now) : now.transcript && now.kind !== "transcripts" ? pickView(now) : previewOf(now)) : null,
    button(t.another, () => leave(), { class: "text plain" }),
  ];
}
function leave(): void {
  notice = "";
  job = undefined;
  picking = undefined;
  view = "home";
  draw();
}

const prose = (now: Job): HTMLElement => h("div", { class: "prose", label: t.preview }, bodyOf(now, lang, headingOf(now)).slice(0, 6_000));
function previewOf(now: Job): HTMLElement {
  const rows = rowsOf(now, lang, say);
  const line = (row: Item): Child[] => {
    const facts = [row.kind, row.author?.name ?? row.author?.username, typeof row.rating === "number" ? `${row.rating}/5` : null, when(row.published_at), typeof row.metrics?.likes === "number" ? `${lang === "zh" ? "赞" : "Likes"} ${row.metrics.likes.toLocaleString("en-US")}` : null];
    return [h("span", { class: "clip" }, now.kind === "transcripts" ? titleOf(row) || t.untitled : String(row.title || row.text || t.untitled)), h("small", null, now.kind === "transcripts" ? (row.said ?? String(row.words ?? "").slice(0, 60)) : facts.filter(Boolean).join(" · "))];
  };
  return h("section", { class: "card" }, h("ul", { class: "list" }, ...rows.slice(0, 5).map((row) => h("li", null, ...line(row)))), rows.length > 5 ? h("p", { class: "small mut" }, t.more(rows.length - 5)) : null);
}

// --- from the works to their words: which videos, and at what most -----------------------------------------------------------
function pickView(now: Job): HTMLElement {
  const videos = now.rows.map((row, index) => ({ row, index })).filter(({ row }) => row.type === "video" || (!row.type && now.videos === true));
  if (videos.length === 0) return previewOf(now);
  picking ??= new Set();
  const chosen = picking;
  const most = (row: Item): number => transcriptQuote(now.prices, now.transcript!, row.ext?.duration).most;
  const total = videos.filter(({ index }) => chosen.has(index)).reduce((sum, { row }) => sum + most(row), 0);
  const all = videos.every(({ index }) => chosen.has(index));
  return h(
    "section",
    { class: "card" },
    h("div", { class: "row" }, h("h3", null, t.pick), button(all ? t.pickNone : t.pickAll, () => (all ? chosen.clear() : videos.forEach(({ index }) => chosen.add(index)), draw()), { class: "text" })),
    h("p", { class: "small mut" }, t.pickNote),
    h("div", { class: "go" }, h("span", { class: "cost" }, `${t.picked(chosen.size)}${chosen.size > 0 ? `${lang === "zh" ? "，" : ", "}${lang === "zh" ? "最多" : "at most"} ${money(total)}` : ""}`), button(t.transcribe, () => transcribeAll(now, videos.filter(({ index }) => chosen.has(index)).map(({ row }) => ({ row, most: most(row) }))), { disabled: chosen.size === 0 })),
    h(
      "ul",
      { class: "list pick" },
      ...videos.slice(0, pickShown).map(({ row, index }) => {
        const facts = [when(row.published_at), typeof row.ext?.duration === "number" ? clock(row.ext.duration) : null, typeof row.metrics?.likes === "number" ? `${lang === "zh" ? "赞" : "Likes"} ${row.metrics.likes.toLocaleString("en-US")}` : typeof row.metrics?.views === "number" ? `${lang === "zh" ? "播放" : "Views"} ${row.metrics.views.toLocaleString("en-US")}` : null, money(most(row))];
        return h("li", null, h("label", null, h("input", { type: "checkbox", checked: chosen.has(index), on: { change: () => (chosen.has(index) ? chosen.delete(index) : chosen.add(index), draw()) } }), h("span", null, h("span", { class: "clip" }, titleOf(row) || t.untitled), h("small", null, facts.filter(Boolean).join(" · ")))));
      }),
    ),
    videos.length > pickShown ? button(t.showMore(Math.min(100, videos.length - pickShown)), () => ((pickShown += 100), draw()), { class: "text" }) : null,
  );
}
async function transcribeAll(from: Job, posts: { row: Item; most: number }[]): Promise<void> {
  const signed = login();
  if (running || starting || !signed) return;
  const capability = from.transcript!;
  starting = true;
  notice = "";
  const ok = await allowed(signed, transcriptQuote(from.prices, capability).most, [capability]);
  starting = false;
  // Another account came, or another job was opened, meanwhile.
  if (!ok || login() !== signed || job !== from) return draw();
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
const headingOf = (now: Job): string => {
  const platform = platformName(now);
  return [platform, jobName(now.kind, now.page), now.title].filter(Boolean).join(" · ");
};
async function save(now: Job, form: "xlsx" | "csv" | "md"): Promise<void> {
  const heading = headingOf(now);
  const content = form === "md" ? markdownOf(now, lang, heading, say) : form === "csv" ? csvOf(sheetOf(now, lang, say)) : await xlsxOf(sheetOf(now, lang, say), aboutOf(now, lang, heading), lang === "zh" ? ["数据", "说明"] : ["Data", "About"], lang === "zh" ? "续" : "part");
  const type = { xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", csv: "text/csv;charset=utf-8", md: "text/markdown;charset=utf-8" }[form];
  const url = URL.createObjectURL(new Blob([content as BlobPart], { type }));
  const id = now.title || /([\w-]{6,})\/?(?:\?.*)?$/.exec(now.link)?.[1];
  const anchor = h("a", { href: url });
  anchor.removeAttribute("target");
  anchor.download = `${fileName([platformName(now).replace(/[（(].*$/, ""), jobName(now.kind, now.page), id])}.${form}`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// As much of it as an AI takes in one message, then what to ask of it.
const COPY_MOST = 100_000;
const flash = (made: HTMLButtonElement, said: string, back: string): void => {
  made.textContent = said;
  setTimeout(() => (made.textContent = back), 1_600);
};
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
      await navigator.clipboard.writeText(`${text}\n${t.prompt[now.kind]}\n`);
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
    const sheet = sheetOf(now, lang, say);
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

// --- what was exported before ---------------------------------------------------------------------------------------------------
function recentView(): HTMLElement | null {
  if (recent.length === 0) return null;
  return h(
    "section",
    { class: "card" },
    h("div", { class: "row" }, h("h3", null, t.recent), button(t.clear, async () => {
      for (const { id } of recent) await forgetJob(id);
      recent = [];
      draw();
    }, { class: "text plain" })),
    h("ul", { class: "list recent" }, ...recent.map((each) => h("li", null, h("span", { class: "t" }, headingOf(each)), h("small", null, `${when(new Date(each.startedAt).toISOString())}${each.state === "paused" ? ` · ${t.unfinished}` : ""}${each.open.length > 0 ? ` · ${t.unsettled}` : ""}`), button(t.open, () => ((job = each), (picking = undefined), (notice = ""), (view = "job"), draw()), { class: "text" })))),
    h("p", { class: "small mut" }, t.recentNote),
  );
}

// --- signing in -------------------------------------------------------------------------------------------------------------------
function signin(): (HTMLElement | null)[] {
  const trouble = notice ? h("div", { class: "note" }, notice) : null;
  if (link) {
    const { check_code: code, url } = link;
    return [h("section", { class: "card" }, h("h2", null, t.waiting), h("div", null, h("span", { class: "small mut" }, t.code), h("div", { class: "code" }, code)), h("p", { class: "mut" }, t.waitingText), new URL(url).searchParams.has("client") ? null : h("p", { class: "small mut" }, t.waitingCli), h("div", { class: "bar open" }, h("i", null)), h("div", { class: "actions" }, button(t.openAgain, () => browser.tabs.create({ url }), { class: "btn line" }), button(t.cancel, () => (drop(), endLink("")), { class: "btn line" })))];
  }
  const key = h("input", { type: "password", hint: t.keyHint, label: t.keyHint });
  key.autocomplete = "off";
  return [
    trouble,
    h("section", { class: "card" }, h("h2", null, t.signInTitle), h("p", { class: "mut" }, t.signInText), button(t.signIn, startLink, { class: "btn wide" }), h("details", null, h("summary", null, t.haveKey), h("form", { on: { submit: (event) => (event.preventDefault(), void useKey(key.value.trim())) } }, h("div", { class: "field" }, key), h("div", { class: "row" }, h("span", { class: "small mut" }, t.keySafe), h("button", { class: "btn line", type: "submit" }, t.save))))),
    button(t.back, () => ((notice = ""), (view = "home"), draw()), { class: "text plain" }),
  ];
}
async function startLink(): Promise<void> {
  notice = "";
  try {
    const started = await askLink(open);
    if (!started) return;
    // The page's Chinese address where the browser is Chinese; the link's ID, and who asked, is all it reads.
    const url = `${site(consoleUrl("link", lang))}&${new URL(started.verification_url).searchParams.toString()}`;
    link = { ...started, url };
    await browser.storage.session.set({ link });
    await browser.tabs.create({ url });
    draw();
    void waitForLink();
  } catch (error) {
    await endLink(say(error instanceof ApiError ? error.body : { code: "network" }));
  }
}
async function waitForLink(): Promise<void> {
  const mine = link!;
  const key = await approved(mine, open);
  // Cancelled, or signed in some other way.
  if (link !== mine) return;
  await endLink(key ? "" : t.linkOver);
  if (key) await useKey(key);
}
async function endLink(said: string): Promise<void> {
  link = undefined;
  notice = said;
  await browser.storage.session.remove("link");
  draw();
}
async function useKey(key: string): Promise<void> {
  if (!key) return;
  try {
    if (!(await signIn(key))) return;
  } catch (error) {
    notice = error instanceof ApiError && error.code !== "unauthorized" ? say(error.body) : t.keyWrong;
    return draw();
  }
  notice = "";
  await readRecent(login()!);
  // Back to what was being asked for, as it was chosen: its price is shown again, and pressed again.
  view = "home";
  offer();
  draw();
}
// The key is taken off this computer: what runs with it stops, and nothing of it is shown any more.
async function leaveKey(said = ""): Promise<void> {
  const out = signOut();
  job = undefined;
  picking = undefined;
  recent = [];
  notice = said;
  view = said ? "signin" : "consent";
  offer();
  draw();
  await out;
}
// The person's own signing out also takes back what they agreed to: the panel asks anew.
async function leaveAccount(): Promise<void> {
  await Promise.all([forgetAgreed(), leaveKey()]);
}
async function readRecent(mine: Login): Promise<void> {
  const kept = await keptJobs(mine.account!.keyId).catch(() => []);
  if (login() === mine) recent = kept;
}
// The balance and the exports as they are now. Which exports are this key's is known once the service has said whose
// key it is.
async function look(mine: Login): Promise<void> {
  try {
    await refresh(mine);
  } catch {
    if (login() === mine) await leaveKey(t.errors.unauthorized!);
    return;
  }
  if (mine.account) await readRecent(mine);
}

function accountView(): HTMLElement[] {
  const to = (text: string, path: string): HTMLElement => h("a", { href: site(path) }, text);
  const { account } = login() ?? {};
  return [
    h("section", { class: "card" }, h("h2", null, t.account), h("div", { class: "facts" }, h("b", null, account ? cents(account.balance) : "…")), h("dl", null, h("dt", null, t.key), h("dd", null, account ? `${account.prefix}…` : "…")), h("div", { class: "links" }, to(t.topUp, consoleUrl("billing", lang)), to(t.usage, consoleUrl("calls", lang)), to(t.privacy, legalUrl("privacy", lang))), button(t.signOut, leaveAccount, { class: "btn line" }), h("p", { class: "small mut" }, `${t.signOutNote} v${browser.runtime.getManifest().version}`)),
    button(t.back, () => ((view = job ? "job" : "home"), draw()), { class: "text plain" }),
  ];
}

// --- the toolbar click, and the start ----------------------------------------------------------------------------------------------
function clicked(given: Click | undefined): void {
  if (!given) return;
  // Read once; the address as the browser had it is not kept.
  void browser.storage.session.remove(clickKey(windowId));
  if (running) return;
  input.value = /^https?:/.test(given.url) ? given.url : "";
  job = undefined;
  ask(input.value);
}

async function start(): Promise<void> {
  el("link-label").textContent = t.linkLabel;
  input.placeholder = t.linkHint;
  const page = el<HTMLButtonElement>("page");
  page.textContent = t.usePage;
  page.addEventListener("click", async () => {
    if (await readPage()) return;
    found = { kind: "none", why: "empty" };
    notice = t.noPage;
    view = "home";
    draw();
  });
  el("ask").addEventListener("submit", (event) => (event.preventDefault(), ask(input.value)));
  // At once: what is offered is never of a link that is no longer the one above it.
  input.addEventListener("input", () => ask(input.value));
  input.addEventListener("focus", () => input.select());
  el("account").addEventListener("click", () => {
    view = login() ? "account" : "signin";
    notice = "";
    draw();
  });
  // Held until this panel is gone, and waited for while another window has it: that one signs in, fetches, clears and
  // reads what is kept, and this one does none of it.
  const said = setTimeout(draw, 200);
  await new Promise<void>((mine) => void navigator.locks.request("panel", () => (mine(), new Promise(() => undefined))));
  clearTimeout(said);

  windowId = (await browser.windows.getCurrent()).id ?? -1;
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "session" && view !== "consent") clicked(changes[clickKey(windowId)]?.newValue);
  });
  // Back from topping up, say: the balance shown is the one there is.
  window.addEventListener("focus", async () => {
    const mine = login();
    if (!mine || running) return;
    const was = mine.account?.balance;
    await look(mine);
    // Drawn anew only for a change: a press may be under way.
    if (mine.account?.balance !== was) draw();
  });
  view = "consent";
  if (await hasAgreed()) await enter();
  else draw();
}
async function enter(): Promise<void> {
  view = "home";
  const at = clickKey(windowId);
  const [key, session] = await Promise.all([keptKey(), browser.storage.session.get([at, "link"])]);
  if (key) resume(key);
  clicked(session[at]);
  draw();
  const mine = login();
  if (mine) {
    await look(mine);
    draw();
    return;
  }
  void keptJobs("").catch(() => undefined);
  if (session.link && session.link.until > Date.now()) {
    link = session.link;
    view = "signin";
    draw();
    void waitForLink();
  }
}
void start();
