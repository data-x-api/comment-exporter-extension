// What an export is as a file: one table of columns and rows, written as Excel, CSV or Markdown, and a text as
// Markdown. A column nobody has a value in is left out. A commenter is given by the name shown, never by the account's
// ID, as on the site's own exports.
import type { Item } from "./api.js";
import { PLATFORMS, type Text } from "./platforms.js";
import { gotOf, searchedOut, shortOf, threaded, type Job } from "./run.js";
import { sayBill, saySearchedOut, sayShort } from "./text.js";
import { zip } from "./zip.js";

export type Lang = "zh" | "en";
export type Cell = string | number | null;
interface Column {
  name: Text;
  value: (row: Item) => Cell | undefined;
  // How wide it is in Excel, in characters.
  wide?: number;
}
export interface Sheet {
  columns: { name: string; wide: number }[];
  rows: Cell[][];
}

const words = (value: unknown): string | null => (typeof value === "string" && value.trim() !== "" ? value.trim() : null);
const figure = (value: unknown): number | null => (typeof value === "number" ? value : null);
const two = (value: number): string => String(value).padStart(2, "0");
// A time in this computer's own time zone, as text a spreadsheet sorts.
export const when = (value: unknown): string | null => {
  const at = typeof value === "string" ? new Date(value) : null;
  return at && !Number.isNaN(at.getTime()) ? `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())} ${two(at.getHours())}:${two(at.getMinutes())}` : null;
};
export const clock = (seconds: number): string => {
  const s = Math.max(0, Math.floor(seconds));
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${two(Math.floor(s / 60))}:${two(s % 60)}`;
};
const c = (zh: string, en: string, value: Column["value"], wide = 12): Column => ({ name: { zh, en }, value, wide });

const COMMENTS: readonly Column[] = [
  c("类型", "Type", (row) => row.kind, 8),
  c("昵称", "Name", (row) => words(row.author?.name) ?? words(row.author?.username), 18),
  c("内容", "Text", (row) => words(row.text), 60),
  c("时间", "Time", (row) => when(row.published_at), 17),
  c("点赞", "Likes", (row) => figure(row.metrics?.likes) ?? figure(row.ext?.score), 9),
  c("回复数", "Replies", (row) => figure(row.metrics?.comments), 9),
  c("属地", "Location", (row) => words(row.ext?.ip_location), 10),
  c("链接", "Link", (row) => words(row.url), 30),
  c("编号", "ID", (row) => words(row.id), 22),
  c("回复的是哪条", "In reply to", (row) => words(row.root_id) ?? words(row.parent_id), 22),
];
const REVIEWS: readonly Column[] = [
  c("评分", "Rating", (row) => figure(row.rating), 8),
  c("标题", "Title", (row) => words(row.title), 24),
  c("内容", "Text", (row) => words(row.text), 60),
  c("时间", "Time", (row) => when(row.published_at), 17),
  c("评价者", "Reviewer", (row) => words(row.author?.name), 16),
  c("规格", "Variant", (row) => words(row.variant), 20),
  c("版本", "Version", (row) => words(row.version), 10),
  c("有用", "Helpful", (row) => figure(row.votes) ?? figure(row.metrics?.likes), 8),
  c("商家回复", "Reply from the seller", (row) => words(row.reply) ?? words(row.owner_reply), 30),
  c("图片", "Pictures", (row) => (Array.isArray(row.images) && row.images.length > 0 ? row.images.join("\n") : null), 30),
  c("链接", "Link", (row) => words(row.url), 30),
  c("编号", "ID", (row) => words(row.id), 22),
];
const POSTS: readonly Column[] = [
  c("标题", "Title", (row) => words(row.title), 36),
  c("正文", "Text", (row) => words(row.text), 50),
  c("链接", "Link", (row) => words(row.url), 40),
  c("发布时间", "Published", (row) => when(row.published_at), 17),
  c("作者", "Author", (row) => row.by, 16),
  c("时长（秒）", "Length (s)", (row) => (typeof row.ext?.duration === "number" ? Math.round(row.ext.duration) : null), 10),
  c("播放/阅读", "Views", (row) => figure(row.metrics?.views), 11),
  c("点赞", "Likes", (row) => figure(row.metrics?.likes) ?? figure(row.ext?.score), 9),
  c("评论", "Comments", (row) => figure(row.metrics?.comments), 9),
  c("分享", "Shares", (row) => figure(row.metrics?.shares), 9),
  c("收藏", "Saves", (row) => figure(row.metrics?.favorites), 9),
  c("转发", "Reposts", (row) => figure(row.metrics?.reposts), 9),
  c("弹幕", "Bullet comments", (row) => figure(row.ext?.danmaku), 9),
  c("话题", "Hashtags", (row) => (Array.isArray(row.hashtags) && row.hashtags.length > 0 ? row.hashtags.map((each: string) => `#${each}`).join(" ") : null), 20),
  c("编号", "ID", (row) => words(row.id), 22),
];
const CLIPS: readonly Column[] = [
  c("标题", "Title", (row) => words(row.title) ?? words(row.text), 36),
  c("文字稿", "Transcript", (row) => words(row.words), 80),
  c("链接", "Link", (row) => words(row.url), 40),
  c("发布时间", "Published", (row) => when(row.published_at), 17),
  c("时长（秒）", "Length (s)", (row) => (typeof row.ext?.duration === "number" ? Math.round(row.ext.duration) : null), 10),
  c("没转成的原因", "Why there is no text", (row) => words(row.said), 30),
  c("编号", "ID", (row) => words(row.id), 22),
];

// A post that came without its address gets it from its ID, where the platform's can be made so.
function linked(job: Job, post: Item): Item {
  const link = PLATFORMS.find((each) => each.id === job.platform)?.link;
  const id = words(post.id);
  return link && id && !words(post.url) ? { ...post, url: link(id) } : post;
}

// The rows of a job as they are shown and written: replies under their comment, the author only where there are more
// than one, a video's words beside it. `say` words an error (text.ts).
export function rowsOf(job: Job, lang: Lang, say: (error: { code: string }) => string = (error) => error.code): Item[] {
  if (job.kind === "comments") {
    const rows = threaded(job);
    // Said only where replies are among them.
    const mixed = rows.some((row) => row.root_id || row.parent_id) && rows.some((row) => !(row.root_id || row.parent_id));
    const kinds = lang === "zh" ? ["评论", "回复"] : ["Comment", "Reply"];
    return mixed ? rows.map((row) => ({ ...row, kind: kinds[row.root_id || row.parent_id ? 1 : 0] })) : rows.map((row) => ({ ...row, root_id: null, parent_id: null }));
  }
  if (job.kind === "posts" || job.kind === "search") {
    const authors = new Set(job.rows.map((row) => row.author?.name ?? row.author?.username));
    const rows = job.rows.map((row) => linked(job, row));
    return authors.size > 1 || job.kind === "search" ? rows.map((row) => ({ ...row, by: words(row.author?.name) ?? words(row.author?.username) })) : rows;
  }
  if (job.kind === "transcripts") return job.clips.map((clip) => ({ ...linked(job, clip.post), words: clip.state === "done" ? clip.text?.text : null, said: clip.error ? say(clip.error) : null }));
  return job.rows;
}
const COLUMNS = { comments: COMMENTS, reviews: REVIEWS, posts: POSTS, search: POSTS, transcripts: CLIPS } as const;

export function sheetOf(job: Job, lang: Lang, say?: (error: { code: string }) => string): Sheet {
  const rows = rowsOf(job, lang, say);
  const columns = COLUMNS[job.kind as keyof typeof COLUMNS] ?? POSTS;
  const all = columns.map((column) => ({ column, cells: rows.map((row) => column.value(row) ?? null) }));
  const kept = all.filter(({ cells }) => cells.some((cell) => cell !== null));
  return { columns: kept.map(({ column }) => ({ name: column.name[lang], wide: column.wide ?? 12 })), rows: rows.map((_, index) => kept.map(({ cells }) => cells[index]!)) };
}

// What other people wrote is never a formula: an apostrophe before what a spreadsheet would run.
const unrun = (value: Cell): string => (value === null ? "" : typeof value === "string" && /^\s*[=+\-@\t\r＝＋－＠]/.test(value) ? `'${value}` : String(value));

// --- CSV: opened by Excel as UTF-8, no cell read as a formula ----------------------------------------------------------
function csvCell(value: Cell): string {
  const safe = unrun(value);
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
export const csvOf = (sheet: Sheet): string => `\uFEFF${[sheet.columns.map((column) => column.name), ...sheet.rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;

// --- pasted into a spreadsheet: the same table twice, as text and as HTML, and each takes the one it reads best -------
// A cell stays one cell: line breaks and tabs in it are a space.
const oneLine = (value: Cell): string => unrun(typeof value === "string" ? value.replace(/\s*[\t\n\v\f\r\u0085\u2028\u2029]+\s*/g, " ").trim() : value);
// A quote at its start would open a cell that runs on over the ones after it.
const tsvCell = (value: Cell): string => oneLine(value).replace(/^"[\s\S]*$/, (text) => `"${text.replaceAll('"', '""')}"`);
export const tsvOf = (sheet: Sheet): string => [sheet.columns.map((column) => column.name), ...sheet.rows].map((row) => row.map(tsvCell).join("\t")).join("\n");
export function htmlOf(given: Sheet, on = "+"): string {
  const sheet = spread(given, on);
  // Text is said to be text: an ID of twenty digits is not a number to be rounded.
  const cell = (value: Cell): string => (typeof value === "string" ? `<td style="mso-number-format:'\\@'">${xml(oneLine(value))}</td>` : `<td>${oneLine(value)}</td>`);
  const rows = [sheet.columns.map((column) => column.name), ...sheet.rows].map((row) => `<tr>${row.map(cell).join("")}</tr>`);
  return `<meta charset="utf-8"><table>${rows.join("")}</table>`;
}

// --- Excel: the least an .xlsx has to hold. Text is written as text, so nothing in it is a formula, and an ID of many
// digits stays the ID ------------------------------------------------------------------------------------------------
// What XML 1.0 has no place for, and halves of a character cut in two.
const UNFIT = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
const xml = (text: string): string => text.replace(UNFIT, "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const CELL_MOST = 32_767;
const columnName = (index: number): string => (index >= 26 ? columnName(Math.floor(index / 26) - 1) : "") + String.fromCharCode(65 + (index % 26));
function sheetXml(rows: readonly (readonly Cell[])[], widths: readonly number[]): string {
  const cell = (value: Cell, row: number, column: number): string => {
    if (value === null) return "";
    const at = `${columnName(column)}${row + 1}`;
    if (typeof value === "number") return `<c r="${at}"><v>${value}</v></c>`;
    // Lines show as lines; not where the text is so long that its row would fill the screen.
    const style = row === 0 ? ' s="1"' : value.length <= 1_000 && value.includes("\n") ? ' s="2"' : "";
    return `<c r="${at}" t="inlineStr"${style}><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
  };
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.map((row, r) => `<row r="${r + 1}">${row.map((value, column) => cell(value, r, column)).join("")}</row>`).join("")}</sheetData></worksheet>`;
}
// A cell holds so much and no more: what is longer goes on in a column of its own beside it, cut at a character.
function spread(sheet: Sheet, on: string): Sheet {
  const columns: Sheet["columns"] = [];
  const rows: Cell[][] = sheet.rows.map(() => []);
  sheet.columns.forEach((column, at) => {
    const cut = sheet.rows.map((row) => (typeof row[at] === "string" && row[at].length > CELL_MOST ? pieces(row[at]) : [row[at] ?? null]));
    const wide = Math.max(1, ...cut.map((each) => each.length));
    for (let n = 0; n < wide; n += 1) {
      columns.push(n === 0 ? column : { ...column, name: `${column.name} ${on} ${n + 1}` });
      cut.forEach((each, row) => rows[row]!.push(each[n] ?? null));
    }
  });
  return { columns, rows };
}
function pieces(text: string): string[] {
  const out: string[] = [];
  for (let from = 0; from < text.length; ) {
    let to = Math.min(text.length, from + CELL_MOST);
    if (to < text.length && /[\uD800-\uDBFF]/.test(text[to - 1]!)) to -= 1;
    out.push(text.slice(from, to));
    from = to;
  }
  return out;
}
export async function xlsxOf(given: Sheet, about: readonly (readonly [string, string])[], names: readonly [string, string], on = "+"): Promise<Uint8Array> {
  const sheet = spread(given, on);
  const relation = (id: number, type: string, target: string): string => `<Relationship Id="rId${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"/>`;
  const relations = (inner: string): string => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${inner}</Relationships>`;
  return zip([
    ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${[1, 2].map((n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", relations(relation(1, "officeDocument", "xl/workbook.xml"))],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((name, index) => `<sheet name="${xml(name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", relations(relation(1, "worksheet", "worksheets/sheet1.xml") + relation(2, "worksheet", "worksheets/sheet2.xml") + relation(3, "styles", "styles.xml"))],
    ["xl/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf fontId="0" xfId="0"/><xf fontId="1" xfId="0" applyFont="1"/><xf fontId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ["xl/worksheets/sheet1.xml", sheetXml([sheet.columns.map((column) => column.name), ...sheet.rows], sheet.columns.map((column) => column.wide))],
    ["xl/worksheets/sheet2.xml", sheetXml(about, [18, 60])],
  ]);
}

// --- Markdown ------------------------------------------------------------------------------------------------------------
// What people wrote stays text: no tag of theirs is one in the file.
const plain = (text: string): string => text.replace(/<(?=[a-z/!])/gi, "&lt;");
const inRow = (value: Cell): string => (value === null ? "" : plain(String(value)).replace(/\s*[\r\n]+\s*/g, " ").replaceAll("|", "\\|"));
export const tableOf = (sheet: Sheet): string => [sheet.columns.map((column) => column.name), sheet.columns.map(() => "---"), ...sheet.rows].map((row) => `| ${row.map(inRow).join(" | ")} |`).join("\n");

const line = (text: string | null | undefined): string => String(text ?? "").replace(/\s+/g, " ").trim();
const facts = (item: Item, lang: Lang, link: string): string => {
  const zh = lang === "zh";
  const numbers: [string, unknown][] = [[zh ? "播放/阅读" : "Views", item.metrics?.views], [zh ? "点赞" : "Likes", item.metrics?.likes], [zh ? "评论" : "Comments", item.metrics?.comments], [zh ? "分享" : "Shares", item.metrics?.shares], [zh ? "收藏" : "Saves", item.metrics?.favorites]];
  const said = [
    [zh ? "作者" : "Author", line(item.author?.name ?? item.author?.username)],
    [zh ? "发布时间" : "Published", when(item.published_at) ?? ""],
    [zh ? "原文" : "Link", item.final_url ?? item.url ?? link],
    [zh ? "数据" : "Figures", numbers.filter(([, value]) => typeof value === "number").map(([name, value]) => `${name} ${value}`).join(zh ? "，" : ", ")],
  ];
  return said.filter(([, value]) => value).map(([name, value]) => `- ${name}${zh ? "：" : ": "}${value}`).join("\n");
};

// A page's text as Markdown: its title, where it is from, what it says, its pictures.
export function articleOf(item: Item, lang: Lang, link: string): string {
  // Without the page's own header block (its description and tags), which is no part of what it says.
  const body = (words(item.ext?.markdown) ?? words(item.markdown) ?? words(item.text) ?? "").replace(/^---\n[\s\S]*?\n---\n+/, "");
  const title = line(item.title) || line(item.text).slice(0, 60) || link;
  // An article's own Markdown has its pictures in place.
  const pictures = !item.ext?.markdown && !item.markdown && Array.isArray(item.images) ? item.images.map((url: string) => `![](${url})`).join("\n\n") : "";
  const tags = Array.isArray(item.hashtags) && item.hashtags.length > 0 ? item.hashtags.map((each: string) => `#${each}`).join(" ") : "";
  return `${[`# ${title}`, facts(item, lang, link), plain(body), tags, pictures].filter(Boolean).join("\n\n")}\n`;
}

// A video's words as Markdown: the whole text, then the same by time.
export function spokenOf(item: Item, lang: Lang, post: Item, level = 1, unnamed = ""): string {
  const zh = lang === "zh";
  const about = { ...post, ...item.post, author: item.post?.author ?? post.author };
  const title = line(about.title) || line(about.text).slice(0, 60) || unnamed || String(about.url ?? "");
  const head = "#".repeat(level);
  const segments: Item[] = Array.isArray(item.segments) ? item.segments : [];
  const timed = segments.length > 1 ? `${head}# ${zh ? "带时间" : "With times"}\n\n${segments.map((each) => `- [${clock(each.start)}] ${line(each.text)}`).join("\n")}` : "";
  return `${[`${head} ${title}`, facts(about, lang, String(post.url ?? "")), `${head}# ${zh ? "文字稿" : "Transcript"}`, words(item.text) ?? segments.map((each) => line(each.text)).join(zh ? "" : " "), timed].filter(Boolean).join("\n\n")}\n`;
}

// The whole of a job as Markdown, with where it came from, what is missing and what it cost.
export function bodyOf(job: Job, lang: Lang, heading: string, say?: (error: { code: string }) => string): string {
  if (job.kind === "text") return articleOf(job.rows[0] ?? {}, lang, job.link);
  if (job.kind === "transcript") return spokenOf(job.clips[0]?.text ?? {}, lang, { url: job.link }, 1, heading);
  if (job.kind === "transcripts") return `# ${heading}\n\n${job.clips.filter((clip) => clip.state === "done").map((clip) => spokenOf(clip.text ?? {}, lang, linked(job, clip.post), 2)).join("\n")}`;
  return `# ${heading}\n\n${tableOf(sheetOf(job, lang, say))}\n`;
}
const fetchedAt = (job: Job): string => when(new Date(job.finishedAt ?? Date.now()).toISOString()) ?? "";
export function markdownOf(job: Job, lang: Lang, heading: string, say?: (error: { code: string }) => string): string {
  const short = shortOf(job);
  const source = lang === "zh" ? `数据来源：DataXAPI，取数时间 ${fetchedAt(job)}` : `Data source: DataXAPI, fetched at ${fetchedAt(job)}`;
  return `${[bodyOf(job, lang, heading, say), "---\n", ...(short ? [`${sayShort(lang, short, job).join(" ")}\n`] : []), ...(searchedOut(job) ? [`${saySearchedOut(lang, job)}\n`] : []), `${sayBill(lang, job)}\n`].join("\n")}\n${source}\n`;
}

export function aboutOf(job: Job, lang: Lang, heading: string): [string, string][] {
  const zh = lang === "zh";
  const short = shortOf(job);
  return [
    [zh ? "说明" : "About", heading],
    [zh ? "链接" : "Link", job.link],
    [zh ? "条数" : "Rows", `${job.kind === "transcripts" ? job.clips.length : gotOf(job) + job.replyRows.length}${searchedOut(job) ? (zh ? `（${saySearchedOut(lang, job)}）` : ` (${saySearchedOut(lang, job)})`) : ""}`],
    [zh ? "取数时间" : "Fetched at", fetchedAt(job)],
    [zh ? "时区" : "Time zone", Intl.DateTimeFormat().resolvedOptions().timeZone],
    ...(short ? [[zh ? "没取全" : "Not complete", sayShort(lang, short, job).join(" ")] as [string, string]] : []),
    [zh ? "扣费" : "Charged", sayBill(lang, job)],
    [zh ? "数据来源" : "Data source", "DataXAPI · https://dataxapi.com"],
  ];
}

// A name every system takes for a file.
export const fileName = (parts: readonly (string | undefined)[]): string => {
  const day = new Date();
  return [...parts.map((part) => line(part).replace(/[\\/:*?"<>|#%&{}$!'`@+=~^\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40)), `${day.getFullYear()}${two(day.getMonth() + 1)}${two(day.getDate())}`].filter(Boolean).join("_");
};
