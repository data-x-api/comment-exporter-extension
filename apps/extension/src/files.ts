// What an export is as a file: which columns a table of it has (sheet.ts writes it as Excel, CSV or Markdown), and a text
// as Markdown. A commenter is given by the name shown, never by the account's ID, as on the site's own exports.
import type { Item } from "./api.js";
import { PLATFORMS } from "./platforms.js";
import { gotOf, searchedOut, shortOf, threaded, type Job } from "./run.js";
import { c, clock, figure, idOf, line, plain, sheetFrom, tableOf, when, words, type Column, type Lang, type Sheet } from "./sheet.js";
import { saySearchedOut, sayShort, sayWeighed, TEXT } from "./text.js";
import { weighed } from "./viral.js";
import { sayBill } from "./words.js";

const COMMENTS: readonly Column[] = [
  c("类型", "Type", (row) => row.kind, 8),
  c("昵称", "Name", (row) => words(row.author?.name) ?? words(row.author?.username), 18),
  c("内容", "Text", (row) => words(row.text), 60),
  c("时间", "Time", (row) => when(row.published_at), 17),
  c("点赞", "Likes", (row) => figure(row.metrics?.likes) ?? figure(row.ext?.score), 9),
  c("回复数", "Replies", (row) => figure(row.metrics?.comments), 9),
  c("属地", "Location", (row) => words(row.ext?.ip_location), 10),
  c("链接", "Link", (row) => words(row.url), 30),
  idOf("编号", "ID", (row) => words(row.id)),
  idOf("回复的是哪条", "In reply to", (row) => words(row.root_id) ?? words(row.parent_id)),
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
  idOf("编号", "ID", (row) => words(row.id)),
];
const POSTS: readonly Column[] = [
  c("标题", "Title", (row) => words(row.title), 36),
  c("正文", "Text", (row) => words(row.text), 50),
  c("链接", "Link", (row) => words(row.url), 40),
  c("发布时间", "Published", (row) => when(row.published_at), 17),
  c("作者", "Author", (row) => row.by, 16),
  c("作者粉丝数", "Author's followers", (row) => row.fans, 11),
  c("赞是粉丝的几倍", "Likes ÷ followers", (row) => row.over?.likes, 11),
  c("播放是粉丝的几倍", "Views ÷ followers", (row) => row.over?.views, 11),
  c("是这个账号平时的几倍（按赞）", "Times its usual likes", (row) => row.usual?.likes, 11),
  c("是这个账号平时的几倍（按播放）", "Times its usual views", (row) => row.usual?.views, 11),
  c("时长（秒）", "Length (s)", (row) => (typeof row.ext?.duration === "number" ? Math.round(row.ext.duration) : null), 10),
  c("播放/阅读", "Views", (row) => figure(row.metrics?.views), 11),
  c("点赞", "Likes", (row) => figure(row.metrics?.likes) ?? figure(row.ext?.score), 9),
  c("评论", "Comments", (row) => figure(row.metrics?.comments), 9),
  c("分享", "Shares", (row) => figure(row.metrics?.shares), 9),
  c("收藏", "Saves", (row) => figure(row.metrics?.favorites), 9),
  c("转发", "Reposts", (row) => figure(row.metrics?.reposts), 9),
  c("弹幕", "Bullet comments", (row) => figure(row.ext?.danmaku), 9),
  c("话题", "Hashtags", (row) => (Array.isArray(row.hashtags) && row.hashtags.length > 0 ? row.hashtags.map((each: string) => `#${each}`).join(" ") : null), 20),
  idOf("编号", "ID", (row) => words(row.id)),
];
const CLIPS: readonly Column[] = [
  c("标题", "Title", (row) => words(row.title) ?? words(row.text), 36),
  c("文字稿", "Transcript", (row) => words(row.words), 80),
  c("链接", "Link", (row) => words(row.url), 40),
  c("发布时间", "Published", (row) => when(row.published_at), 17),
  c("时长（秒）", "Length (s)", (row) => (typeof row.ext?.duration === "number" ? Math.round(row.ext.duration) : null), 10),
  c("没转成的原因", "Why there is no text", (row) => words(row.said), 30),
  idOf("编号", "ID", (row) => words(row.id)),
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
    const rows = weighed(job).map(({ row }) => linked(job, row));
    return authors.size > 1 || job.kind === "search" ? rows.map((row) => ({ ...row, by: words(row.author?.name) ?? words(row.author?.username) })) : rows;
  }
  if (job.kind === "transcripts") return job.clips.map((clip) => ({ ...linked(job, clip.post), words: clip.state === "done" ? clip.text?.text : null, said: clip.error ? say(clip.error) : null }));
  return job.rows;
}
const COLUMNS = { comments: COMMENTS, reviews: REVIEWS, posts: POSTS, search: POSTS, transcripts: CLIPS } as const;

export const sheetOf = (job: Job, lang: Lang, say?: (error: { code: string }) => string): Sheet => sheetFrom(COLUMNS[job.kind as keyof typeof COLUMNS] ?? POSTS, rowsOf(job, lang, say), lang);

// --- Markdown ------------------------------------------------------------------------------------------------------------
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
  return `${[bodyOf(job, lang, heading, say), "---\n", ...(short ? [`${sayShort(lang, short, job).join(" ")}\n`] : []), ...(searchedOut(job) ? [`${saySearchedOut(lang, job)}\n`] : []), ...sayWeighed(lang, job).map((each) => `${each}\n`), `${sayBill(TEXT[lang], job)}\n`].join("\n")}\n${source}\n`;
}

export function aboutOf(job: Job, lang: Lang, heading: string): [string, string][] {
  const zh = lang === "zh";
  const short = shortOf(job);
  return [
    [zh ? "说明" : "About", heading],
    [zh ? "链接" : "Link", job.link],
    [zh ? "条数" : "Rows", `${job.kind === "transcripts" ? job.clips.length : gotOf(job) + job.replyRows.length}${searchedOut(job) ? (zh ? `（${saySearchedOut(lang, job)}）` : ` (${saySearchedOut(lang, job)})`) : ""}`],
    ...sayWeighed(lang, job).map((each, at): [string, string] => [at > 0 ? "" : zh ? "倍数" : "Multiples", each]),
    [zh ? "取数时间" : "Fetched at", fetchedAt(job)],
    [zh ? "时区" : "Time zone", Intl.DateTimeFormat().resolvedOptions().timeZone],
    ...(short ? [[zh ? "没取全" : "Not complete", sayShort(lang, short, job).join(" ")] as [string, string]] : []),
    [zh ? "扣费" : "Charged", sayBill(TEXT[lang], job)],
    [zh ? "数据来源" : "Data source", "DataXAPI · https://dataxapi.com"],
  ];
}
