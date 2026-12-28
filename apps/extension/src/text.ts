// Every word of this extension that the others do not share (words.ts), in Chinese and English: the two have the same
// keys, held by the type.
import type { PageKind } from "./platforms.js";
import type { Job, Short } from "./run.js";
import type { Lang } from "./sheet.js";
import { fansBy, usualBy, weighed, type By, type Limits } from "./viral.js";
import { n, WORDS, type SharedWords } from "./words.js";

const zh = {
  // What a page is.
  kinds: { video: "视频", note: "笔记", post: "帖子", article: "文章", answer: "回答", question: "问题", account: "主页", channel: "主页", column: "专栏", community: "社区", product: "商品", app: "应用", business: "商家", topic: "帖子", book: "图书和音乐", search: "搜索", webpage: "网页" } satisfies { [kind in PageKind]: string },
  is: (platform: string, kind: string) => `${platform} · ${kind}`,

  // Asked once, before anything is used.
  consent: [
    ["网址", "你点插件图标时，读取当前页面的网址，认出它是视频、主页、文章还是搜索结果。平时不看你开了哪些网页。"],
    ["取数", "你点“开始”或“免费导出”后，把界面上显示的那个链接、其中的编号或搜索词发给 DataXAPI，取回你要的内容。不读页面内容。"],
    ["登录", "DataXAPI 的 Key 存在这台电脑的浏览器里，不加密，只用来取数和扣费。公用电脑上用完请退出登录。"],
    ["结果", "最近 10 次导出存在这台电脑上，7 天后自动删除，也可以随时清空。"],
  ] as [string, string][],

  // The top: a link, and the page now open.
  linkLabel: "链接",
  linkHint: "粘贴作品、主页或搜索页的链接",
  usePage: "读取当前页",
  noPage: "先打开要处理的页面，再点一下浏览器工具栏上的 DataXAPI 图标；或者把链接粘贴到上面。",
  notLink: "没有认出链接。请粘贴以 http 开头的完整网址，或者整段分享文字。",
  privatePage: "这是只有你的电脑或内网能打开的地址，这里取不到。",
  cutLink: "这个链接不完整，后面被省略了。请从地址栏复制完整的网址。",
  unknownPage: "认出了平台，但没认出这是哪一种页面。请打开具体的作品、主页、文章或搜索结果，再点一下插件图标。",
  shortNote: "短链接只能取它指向的那一条内容。要取整个账号，请打开主页，用地址栏里的完整网址。",
  keepQuery: "带上网址里问号后面的部分（默认不发送。有些网页少了它会打开别的内容）",
  emptyTitle: "打开页面，再点一下插件图标",
  emptyText: "也可以把链接粘贴到上面。插件只看网址，不读页面内容，也不需要你登录目标平台。",
  can: ["导出评论", "导出账号作品", "导出搜索结果", "找低粉爆款", "视频转文字", "文章存成 Markdown"],
  shortAsk: "这是短链接，看不出是哪一种。它是：",
  notThisPlatform: "这个页面可以存成 Markdown。评论、作品和转文字要在具体的作品页、主页或搜索结果页上用。",

  // The jobs.
  job: { comments: "导出评论", reviews: "导出评价", posts: "导出作品", search: "导出搜索结果", transcript: "视频转文字", text: "存成 Markdown", transcripts: "批量转文字" },
  jobOfPosts: { question: "导出回答", community: "导出帖子", column: "导出文章" } as { [kind in PageKind]?: string },
  jobOfAuthor: "导出这个账号的作品",
  about: {
    comments: "昵称、内容、时间、点赞和回复数",
    reviews: "评分、内容和时间",
    posts: "标题、链接、发布时间和互动数",
    postsText: "标题、链接、发布时间和互动数，导出后可勾选视频转文字",
    search: "标题、链接、作者和互动数",
    searchText: "标题、链接、作者和互动数，导出后可勾选视频转文字",
    searchFans: "标题、链接、作者粉丝数和互动数，导出后可以只留低粉爆款",
    transcript: "全文和带时间的分段",
    text: "标题、作者、正文和图片链接",
    textWeb: "网页的标题和正文",
  },
  howMany: "条数",
  items: (count: number) => `${n(count)} 条`,
  which: "取哪些",
  order: "排序",
  searched: (words: string) => `“${words}”`,
  searchedOut: (got: string, want: string) => `你要 ${want} 条，这个搜索词只有这 ${got} 条，已经取完`,
  withReplies: "连回复一起导出",
  nested: "已包含回复",
  firstReplies: "每条评论只有最前面的几条回复",
  place: (region: string, lang?: string) => `${region} 站${lang ? `，语言 ${lang}` : ""}的评价`,
  choose: "请选择",
  chooseFirst: "先选要取哪一类",
  cost: (about: string, most: string) => (about === most ? `最多 ${most}` : `约 ${about}，最多 ${most}`),
  costMinute: (call: string, short: string, minute: string) => `5 分钟内最多 ${short}，更长的每分钟再加 ${minute}，会先问你`,

  // Without an account: the first ones free, on the site.
  freeFirst: (count: number) => `前 ${n(count)} 条免费，不用注册`,
  freeWhere: "在 DataXAPI 网页上导出，链接会自动填好",
  freeStart: "免费导出",

  // While it runs.
  running: { open: "正在打开链接…", list: "正在取数…", replies: "正在取回复…", transcript: "正在转文字…", long: "视频较长，正在识别，通常要几分钟…", text: "正在读取正文…", transcripts: "正在批量转文字…" },
  got: (count: number) => `已取 ${n(count)} 条`,
  gotReplies: (count: number) => `，回复 ${n(count)} 条`,
  clipsDone: (done: number, all: number) => `已处理 ${n(done)} / ${n(all)} 条`,

  // When it is over.
  noneText: "这个页面没有可以导出的内容，可能是没有人评论、没有作品、没搜到，或者设成了私密。",
  total: (count: number) => `共 ${n(count)} 条`,
  totalReplies: (comments: number, replies: number) => `${n(comments)} 条评论，${n(replies)} 条回复`,
  totalClips: (done: number, all: number) => `${n(done)} 条转好${all > done ? `，${n(all - done)} 条没转成` : ""}`,
  short: {
    max_spend: (got: string, want: string) => `到了这次的花费上限，取到 ${got} 条，你要的是 ${want} 条。`,
    expired: (got: string, want: string) => `隔得太久，这份列表接不上了：取到 ${got} 条，你要的是 ${want} 条。要后面的内容，请重新导出。`,
    unfinished: (got: string, want: string) => `列表没有取完：取到 ${got} 条，你要的是 ${want} 条。`,
    missing: (count: string) => `有 ${count} 条已经取到，但读不回来了：结果只保留 24 小时。`,
    unread: (count: string) => `有 ${count} 条已经取到，还没有读到这台电脑上。点“接着取”读回来，不再扣费。`,
    threads: (count: string, cut: boolean) => `有 ${count} 条评论的回复不全${cut ? "：到了这次的花费上限" : ""}。`,
    clips: (count: string) => `有 ${count} 条视频没有转成文字。`,
  },
  copiedPart: (count: number) => `已复制前 ${n(count)} 条`,

  // What did better than one would expect (viral.ts).
  by: { likes: "赞", views: "播放" } satisfies { [by in By]: string },
  low: "只留低粉爆款，按倍数从高到低",
  lowName: "低粉爆款",
  lowFans: "粉丝不超过",
  lowReach: (by: string) => `${by}不少于`,
  lowTimes: (by: string) => `${by}至少是粉丝的`,
  lowUnit: "倍",
  lowCount: (count: number, all: number) => (count > 0 ? `${n(all)} 条里有 ${n(count)} 条` : `${n(all)} 条里没有一条够这几个门槛，放宽一个再看`),
  lowSaid: (by: string, { fans, reach, times }: Limits, count: number, all: number) => `只留低粉爆款：粉丝不超过 ${n(fans)}，${by}不少于 ${n(reach)}，${by}至少是粉丝的 ${times} 倍；${n(all)} 条里有 ${n(count)} 条，按倍数从高到低排`,
  fansHow: (by: string) => `“${by}是粉丝的几倍”：${by} ÷ 作者粉丝数，粉丝不到 100 的按 100 算`,
  usualHow: (by: string) => `“是这个账号平时的几倍”：这条的${by} ÷ 表里其余作品的${by}的中位数`,
  overFans: (fans: number, times: number | null) => `粉丝 ${n(fans)}${times === null ? "" : `，是粉丝的 ${n(times)} 倍`}`,
  overUsual: (times: number) => `平时的 ${n(times)} 倍`,
  preview: "预览",
  prompt: {
    comments: "上面是一批评论。帮我分析：大家最关心什么、夸什么、抱怨什么，哪些评论值得回复？给我 3 条可以照着做的建议。",
    reviews: "上面是一批评价。帮我分析：买家最满意什么、最不满什么、反复提到哪些问题？给我 3 条可以照着做的建议。",
    posts: "上面是一个账号的作品列表。帮我分析：哪些选题、标题写法和发布时间的互动更高？给我 3 条可以照着做的建议。",
    low: "上面是一个搜索词里粉丝不多却火了的内容，按倍数从高到低排。帮我分析：它们为什么能火，选题、标题和开头有什么共同点？给我 3 个可以照着拍的选题。",
    usual: "上面是一个账号的作品列表，“是这个账号平时的几倍”越大，说明那条越是它的爆款。帮我分析：爆的那几条和其他的差在哪，选题、标题写法和发布时间有什么规律？给我 3 条可以照着做的建议。",
    search: "上面是一个搜索词的搜索结果。帮我分析：大家在讲什么，哪些选题和标题写法的互动更高，还有什么没人讲清楚？给我 3 条可以照着做的建议。",
    transcript: "上面是一条视频的文字稿。帮我总结要点，拆出开头、结构和结尾的写法。",
    transcripts: "上面是同一批视频的文字稿。帮我总结它们共同的选题、开头和结构，给我 3 条可以照着做的建议。",
    text: "上面是一篇文章。帮我总结要点，列出关键数据和结论。",
  },

  // From a list of works to their words.
  pick: "勾选视频转文字",
  pickNote: "勾上要转的视频，会先算出最多花多少。",
  pickAll: "全选",
  pickNone: "全不选",
  picked: (count: number) => `已选 ${n(count)} 条`,
  showMore: (count: number) => `再显示 ${n(count)} 条`,
  transcribe: "开始转文字",
  untitled: "（没有标题）",

  // A long video's price.
  confirmTitle: "这条视频比较长",
  confirmText: (minutes: number | null, cost: string) => `${minutes === null ? "它超过 5 分钟" : `它有 ${n(minutes)} 分钟`}，转成文字最多 ${cost}。现在还没有扣费。`,
  confirmYes: (cost: string) => `继续，最多 ${cost}`,
  confirmMany: (count: number, cost: string, total: string) => `有 ${n(count)} 条视频比预计的长，转成文字最多 ${cost}。这几条现在还没有扣费。继续的话，这一批的上限变成 ${total}。`,
  confirmNo: "不转了",
};

const en: typeof zh = {
  kinds: { video: "video", note: "note", post: "post", article: "article", answer: "answer", question: "question", account: "profile", channel: "channel", column: "column", community: "community", product: "product", app: "app", business: "business", topic: "topic", book: "book or album", search: "search", webpage: "web page" },
  is: (platform, kind) => `${platform} · ${kind}`,

  consent: [
    ["Address", "When you click the icon, it reads the address of the current page to tell a video, a profile, an article and a page of search results apart. It doesn't watch your other browsing."],
    ["Fetching", "When you click Start or Export free, it sends the link you see here, or the ID or search words in it, to DataXAPI to fetch what you asked for. It doesn't read the page."],
    ["Sign-in", "Your DataXAPI key is stored in this browser, unencrypted, and used only to fetch and pay. On a shared computer, sign out when you finish."],
    ["Results", "Your last 10 exports are stored on this computer and deleted after 7 days. You can clear them at any time."],
  ],

  linkLabel: "Link",
  linkHint: "Paste a link to a post, profile or search",
  usePage: "Use this page",
  noPage: "Open the page you want, then click the DataXAPI icon in the browser toolbar. Or paste its link above.",
  notLink: "That doesn't look like a link. Paste the full address, starting with http, or the whole share text.",
  privatePage: "Only your computer or network can open this address, so it can't be fetched.",
  cutLink: "This link is cut short. Copy the full address from the address bar.",
  unknownPage: "We know this site, but not this kind of page. Open a specific post, profile, article or search, then click the extension icon again.",
  shortNote: "A short link gives only the one item it points to. For a whole account, open its page and use the full address.",
  keepQuery: "Send the part after the question mark too (off by default; some pages show something else without it)",
  emptyTitle: "Open a page, then click the extension",
  emptyText: "Or paste a link above. The extension only sees the address. It doesn't read the page, and you don't need to sign in to the platform.",
  can: ["Export comments", "Export an account's posts", "Export search results", "Find viral posts by small accounts", "Turn video into text", "Save articles as Markdown"],
  shortAsk: "A short link doesn't say what it points to. It is a:",
  notThisPlatform: "This page can be saved as Markdown. Comments, posts and transcripts work on a specific post, profile or search.",

  job: { comments: "Export comments", reviews: "Export reviews", posts: "Export posts", search: "Export search results", transcript: "Video to text", text: "Save as Markdown", transcripts: "Videos to text" },
  jobOfPosts: { question: "Export answers", community: "Export posts", column: "Export articles" },
  jobOfAuthor: "Export this account's posts",
  about: {
    comments: "Name, text, time, likes and reply count",
    reviews: "Rating, text and time",
    posts: "Title, link, publish time and engagement",
    postsText: "Title, link, publish time and engagement. Then pick videos to turn into text",
    search: "Title, link, author and engagement",
    searchText: "Title, link, author and engagement. Then pick videos to turn into text",
    searchFans: "Title, link, engagement and the author's followers. Then keep only viral posts by small accounts",
    transcript: "The full text, and the same split by time",
    text: "Title, author, text and picture links",
    textWeb: "The page's title and text",
  },
  howMany: "How many",
  items: (count) => n(count),
  which: "Which",
  order: "Order",
  searched: (words) => `“${words}”`,
  searchedOut: (got, want) => `You asked for ${want}; this search has these ${got} and no more`,
  withReplies: "Include replies",
  nested: "Replies included",
  firstReplies: "Only the first few replies to each comment",
  place: (region, lang) => `Reviews from ${region}${lang ? `, language ${lang}` : ""}`,
  choose: "Choose",
  chooseFirst: "Choose which ones first",
  cost: (about, most) => (about === most ? `At most ${most}` : `About ${about}, at most ${most}`),
  costMinute: (_call, short, minute) => `At most ${short} up to 5 minutes. Longer videos add ${minute} a minute, and we ask you first`,

  freeFirst: (count) => `First ${n(count)} free, no sign-up`,
  freeWhere: "Opens on dataxapi.com with your link filled in",
  freeStart: "Export free",

  running: { open: "Opening the link…", list: "Fetching…", replies: "Fetching replies…", transcript: "Turning it into text…", long: "This is a long video. It usually takes a few minutes…", text: "Reading the text…", transcripts: "Turning videos into text…" },
  got: (count) => `${n(count)} so far`,
  gotReplies: (count) => `, ${n(count)} replies`,
  clipsDone: (done, all) => `${n(done)} of ${n(all)} done`,

  noneText: "There is nothing here to export. The page may have no comments, posts or results, or it may be private.",
  total: (count) => `${n(count)} in total`,
  totalReplies: (comments, replies) => `${n(comments)} comments, ${n(replies)} replies`,
  totalClips: (done, all) => `${n(done)} turned into text${all > done ? `, ${n(all - done)} not` : ""}`,
  short: {
    max_spend: (got, want) => `This reached the most it could cost, with ${got} of the ${want} you asked for.`,
    expired: (got, want) => `Too much time has passed to continue this list, with ${got} of the ${want} you asked for. To get the rest, export again.`,
    unfinished: (got, want) => `The list is not finished: ${got} of the ${want} you asked for.`,
    missing: (count) => `${count} were fetched but can't be read any more: results are kept for 24 hours.`,
    unread: (count) => `${count} were fetched but are not on this computer yet. Continue reads them, with no further charge.`,
    threads: (count, cut) => `${count} comments are missing some replies${cut ? ": this reached the most it could cost" : ""}.`,
    clips: (count) => `${count} videos were not turned into text.`,
  },
  copiedPart: (count) => `Copied the first ${n(count)}`,

  by: { likes: "likes", views: "views" },
  low: "Only viral posts by small accounts, highest multiple first",
  lowName: "viral posts by small accounts",
  lowFans: "Followers at most",
  lowReach: (by) => `${by === "views" ? "Views" : "Likes"} at least`,
  lowTimes: (by) => `${by === "views" ? "Views" : "Likes"} ÷ followers at least`,
  lowUnit: "",
  lowCount: (count, all) => (count > 0 ? `${n(count)} of ${n(all)}` : `None of the ${n(all)} pass all three. Loosen one`),
  lowSaid: (by, { fans, reach, times }, count, all) => `Only viral posts by small accounts: at most ${n(fans)} followers, at least ${n(reach)} ${by}, ${by} at least ${times} times the followers; ${n(count)} of ${n(all)}, highest multiple first`,
  fansHow: (by) => `${by === "views" ? "Views" : "Likes"} ÷ followers: fewer than 100 followers count as 100`,
  usualHow: (by) => `Times its usual ${by}: this post's ${by} ÷ the median of the other posts in the table`,
  overFans: (fans, times) => `${n(fans)} followers${times === null ? "" : `, ${n(times)}×`}`,
  overUsual: (times) => `${n(times)}× its usual`,
  preview: "Preview",
  prompt: {
    comments: "Above is a set of comments. What do people care about most, what do they praise and complain about, and which comments deserve a reply? Give me three suggestions I can act on.",
    reviews: "Above is a set of reviews. What are buyers happiest and unhappiest with, and which problems keep coming up? Give me three suggestions I can act on.",
    posts: "Above is a list of one account's posts. Which topics, title styles and posting times get the most engagement? Give me three suggestions I can act on.",
    low: "Above are the posts of one search that went viral from small accounts, highest multiple first. Why did they take off, and what do their topics, titles and openings have in common? Give me three ideas I could make.",
    usual: "Above is a list of one account's posts. The higher \"Times its usual\", the more that post outdid the rest. What sets the hits apart in topic, title style and posting time? Give me three suggestions I can act on.",
    search: "Above are the results of one search. What are people talking about, which topics and title styles get the most engagement, and what has nobody explained well? Give me three suggestions I can act on.",
    transcript: "Above is the transcript of a video. Summarise its main points, then break down how it opens, how it is structured and how it ends.",
    transcripts: "Above are the transcripts of a set of videos. What do their topics, openings and structure have in common? Give me three suggestions I can act on.",
    text: "Above is an article. Summarise its main points and list the key figures and conclusions.",
  },

  pick: "Pick videos to turn into text",
  pickNote: "Tick the videos you want. You see the most it can cost before it starts.",
  pickAll: "Select all",
  pickNone: "Select none",
  picked: (count) => `${n(count)} selected`,
  showMore: (count) => `Show ${n(count)} more`,
  transcribe: "Turn into text",
  untitled: "(no title)",

  confirmTitle: "This is a long video",
  confirmText: (minutes, cost) => `${minutes === null ? "It is longer than 5 minutes" : `It is ${n(minutes)} minutes long`}. Turning it into text costs at most ${cost}. Nothing has been charged for it yet.`,
  confirmYes: (cost) => `Continue, at most ${cost}`,
  confirmMany: (count, cost, total) => `${n(count)} videos are longer than expected. Turning them into text costs at most ${cost}. Nothing has been charged for them yet. If you continue, this batch costs at most ${total}.`,
  confirmNo: "Don't",
};

export type Words = SharedWords & typeof zh;
export const TEXT: { readonly [lang in Lang]: Words } = { zh: { ...WORDS.zh, ...zh }, en: { ...WORDS.en, ...en } };

// A search with no more to give than this.
export const saySearchedOut = (lang: Lang, job: Job): string => TEXT[lang].searchedOut(n(job.rows.length), n(job.want));

// What was asked for and is not there, a line for each: on the screen and in the files alike.
export function sayShort(lang: Lang, short: Short, job: Job): string[] {
  const { short: words } = TEXT[lang];
  return [
    ...(short.list ? [words[short.list](n(job.count), n(job.want))] : []),
    ...(short.missing > 0 ? [words[job.state === "done" ? "missing" : "unread"](n(short.missing))] : []),
    ...(short.threads > 0 ? [words.threads(n(short.threads), job.repliesCut === true)] : []),
    ...(short.clips > 0 ? [words.clips(n(short.clips))] : []),
  ];
}

// How the multiples in the table are worked out, and which rows were kept by them: under the files' tables and on the
// screen alike.
export function sayWeighed(lang: Lang, job: Job): string[] {
  const t = TEXT[lang];
  const [fans, usual] = [fansBy(job), usualBy(job)];
  if (fans) return [...(job.low ? [t.lowSaid(t.by[fans], job.low, weighed(job).length, job.rows.length)] : []), t.fansHow(t.by[fans])];
  return usual ? [t.usualHow(t.by[usual])] : [];
}
