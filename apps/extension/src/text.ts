// Every word the extension says, in Chinese and English: the two have the same keys, held by the type.
import type { ApiErrorBody } from "./api.js";
import type { Lang } from "./files.js";
import type { PageKind } from "./platforms.js";
import { money } from "./catalog.js";
import { heldOf, spentOf, type Job, type Short } from "./run.js";

const n = (value: number): string => value.toLocaleString("en-US");

const zh = {
  busyTitle: "插件正在另一个窗口里使用",
  busyText: "关掉那个窗口的侧边栏，这里会自动可用。",

  // What a page is.
  kinds: { video: "视频", note: "笔记", post: "帖子", article: "文章", answer: "回答", question: "问题", account: "主页", channel: "主页", column: "专栏", community: "社区", product: "商品", app: "应用", business: "商家", topic: "帖子", book: "图书和音乐", webpage: "网页" } satisfies { [kind in PageKind]: string },
  is: (platform: string, kind: string) => `${platform} · ${kind}`,

  // Asked once, before anything is used.
  consentTitle: "先说清楚会用到什么",
  consent: [
    ["网址", "你点插件图标时，读取当前页面的网址，认出它是视频、主页还是文章。平时不看你开了哪些网页。"],
    ["取数", "你点“开始”后，把界面上显示的那个链接或其中的编号发给 DataXAPI，取回你要的内容。不读页面内容。"],
    ["登录", "DataXAPI 的 Key 存在这台电脑的浏览器里，不加密，只用来取数和扣费。公用电脑上用完请退出登录。"],
    ["结果", "最近 10 次导出存在这台电脑上，7 天后自动删除，也可以随时清空。"],
  ] as [string, string][],
  consentYes: "同意并继续",
  consentMore: "退出登录就是撤回同意。详见",

  // The top: a link, and the page now open.
  linkLabel: "链接",
  linkHint: "粘贴作品、主页或文章的链接",
  usePage: "读取当前页",
  noPage: "先打开要处理的页面，再点一下浏览器工具栏上的 DataXAPI 图标；或者把链接粘贴到上面。",
  notLink: "没有认出链接。请粘贴以 http 开头的完整网址，或者整段分享文字。",
  privatePage: "这是只有你的电脑或内网能打开的地址，这里取不到。",
  cutLink: "这个链接不完整，后面被省略了。请从地址栏复制完整的网址。",
  unknownPage: "认出了平台，但没认出这是哪一种页面。请打开具体的作品、主页或文章，再点一下插件图标。",
  shortNote: "短链接只能取它指向的那一条内容。要取整个账号，请打开主页，用地址栏里的完整网址。",
  keepQuery: "带上网址里问号后面的部分（默认不发送。有些网页少了它会打开别的内容）",
  emptyTitle: "打开页面，再点一下插件图标",
  emptyText: "也可以把链接粘贴到上面。插件只看网址，不读页面内容，也不需要你登录目标平台。",
  can: ["导出评论", "导出账号作品", "视频转文字", "文章存成 Markdown"],
  shortAsk: "这是短链接，看不出是哪一种。它是：",
  notThisPlatform: "这个页面可以存成 Markdown。评论、作品和转文字要在具体的作品页或主页上用。",

  // The jobs.
  job: { comments: "导出评论", reviews: "导出评价", posts: "导出作品", transcript: "视频转文字", text: "存成 Markdown", transcripts: "批量转文字" },
  jobOfPosts: { question: "导出回答", community: "导出帖子", column: "导出文章" } as { [kind in PageKind]?: string },
  jobOfAuthor: "导出这个账号的作品",
  about: {
    comments: "昵称、内容、时间、点赞和回复数",
    reviews: "评分、内容和时间",
    posts: "标题、链接、发布时间和互动数",
    postsText: "标题、链接、发布时间和互动数，导出后可勾选视频转文字",
    transcript: "全文和带时间的分段",
    text: "标题、作者、正文和图片链接",
    textWeb: "网页的标题和正文",
  },
  howMany: "条数",
  items: (count: number) => `${n(count)} 条`,
  which: "取哪些",
  withReplies: "连回复一起导出",
  nested: "已包含回复",
  firstReplies: "每条评论只有最前面的几条回复",
  place: (region: string, lang?: string) => `${region} 站${lang ? `，语言 ${lang}` : ""}的评价`,
  choose: "请选择",
  chooseFirst: "先选要取哪一类",
  checking: "正在查价格…",
  cost: (about: string, most: string) => (about === most ? `最多 ${most}` : `约 ${about}，最多 ${most}`),
  costMinute: (call: string, short: string, minute: string) => `5 分钟内最多 ${short}，更长的每分钟再加 ${minute}，会先问你`,
  start: "开始",
  paused: "这一项正在维护，稍后再来",

  // While it runs.
  running: { open: "正在打开链接…", list: "正在取数…", replies: "正在取回复…", transcript: "正在转文字…", long: "视频较长，正在识别，通常要几分钟…", text: "正在读取正文…", transcripts: "正在批量转文字…" },
  got: (count: number) => `已取 ${n(count)} 条`,
  gotReplies: (count: number) => `，回复 ${n(count)} 条`,
  clipsDone: (done: number, all: number) => `已处理 ${n(done)} / ${n(all)} 条`,
  spentNow: (amount: string) => `已扣 ${amount}`,
  stop: "停止",
  stopping: "正在停下，等这一批取完…",
  keepOpen: "请保持侧边栏打开。关掉会停下，已取到的会保留，再打开可以接着取。",

  // When it is over.
  done: "完成",
  halted: "已停止",
  half: "只取到一部分",
  missed: "这次没取到",
  none: "没有取到内容",
  noneText: "这个页面没有可以导出的内容，可能是没有人评论、没有作品，或者设成了私密。",
  total: (count: number) => `共 ${n(count)} 条`,
  totalReplies: (comments: number, replies: number) => `${n(comments)} 条评论，${n(replies)} 条回复`,
  totalClips: (done: number, all: number) => `${n(done)} 条转好${all > done ? `，${n(all - done)} 条没转成` : ""}`,
  balance: (amount: string) => `余额 ${amount}`,
  // What it cost: the one line of it, on the screen and in the files.
  bill: (charged: string, pending: string | null, over: boolean) => `这次实际扣费 ${charged}${pending ? `，另有最多 ${pending} 没有确认${over ? "，可以在控制台的调用记录里核对" : ""}` : ""}`,
  pending: (amount: string, over: boolean) => `有请求发出去了，但没有收到结果，所以最多 ${amount} 的扣费还没有确认。${over ? "可以在这里核对：" : "点“接着取”会先免费查清楚，已经扣过的不会再扣一次。"}`,
  short: {
    max_spend: (got: string, want: string) => `到了这次的花费上限，取到 ${got} 条，你要的是 ${want} 条。`,
    expired: (got: string, want: string) => `隔得太久，这份列表接不上了：取到 ${got} 条，你要的是 ${want} 条。要后面的内容，请重新导出。`,
    unfinished: (got: string, want: string) => `列表没有取完：取到 ${got} 条，你要的是 ${want} 条。`,
    missing: (count: string) => `有 ${count} 条已经取到，但读不回来了：结果只保留 24 小时。`,
    unread: (count: string) => `有 ${count} 条已经取到，还没有读到这台电脑上。点“接着取”读回来，不再扣费。`,
    threads: (count: string, cut: boolean) => `有 ${count} 条评论的回复不全${cut ? "：到了这次的花费上限" : ""}。`,
    clips: (count: string) => `有 ${count} 条视频没有转成文字。`,
  },
  keyLimit: "调整 Key 上限",
  excel: "下载 Excel",
  csv: "下载 CSV",
  markdown: "下载 Markdown",
  copy: "复制给 AI",
  copied: "已复制",
  copiedPart: (count: number) => `已复制前 ${n(count)} 条`,
  copyFailed: "没能复制，请改用下载",
  goOn: "接着取",
  again: "再试一次",
  back: "返回",
  another: "做下一个",
  more: (count: number) => `还有 ${n(count)} 条，都在下载的文件里`,
  preview: "预览",
  prompt: {
    comments: "上面是一批评论。帮我分析：大家最关心什么、夸什么、抱怨什么，哪些评论值得回复？给我 3 条可以照着做的建议。",
    reviews: "上面是一批评价。帮我分析：买家最满意什么、最不满什么、反复提到哪些问题？给我 3 条可以照着做的建议。",
    posts: "上面是一个账号的作品列表。帮我分析：哪些选题、标题写法和发布时间的互动更高？给我 3 条可以照着做的建议。",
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

  // What was exported before.
  recent: "最近",
  recentNote: "只存在这台电脑上，最多 10 条，7 天后自动删除。",
  clear: "清空",
  open: "打开",
  unfinished: "没取完",
  unsettled: "扣费待确认",

  // Signing in.
  signInTitle: "登录后开始",
  signInText: "需要一个 DataXAPI 账户，按用量从余额里扣费。开始前会显示这次最多扣多少。",
  signIn: "登录 DataXAPI",
  enter: "登录",
  waiting: "在打开的网页里点“同意”",
  waitingText: "那一页会显示同样的核对码。一致再点“同意”，这里会自动登录。",
  waitingCli: "网页上提到的“终端”“命令行”，指的就是这个插件。",
  code: "核对码",
  openAgain: "重新打开网页",
  cancel: "取消",
  linkOver: "这次登录已过期，请重新开始。",
  haveKey: "已经有 API Key？",
  keyHint: "粘贴 API Key",
  save: "保存",
  keySafe: "Key 只存在这台电脑的浏览器里。",
  keyWrong: "这把 Key 用不了：可能抄漏了，或者已经停用。",

  // The account.
  account: "账户",
  key: "Key",
  topUp: "充值",
  usage: "调用记录",
  signOut: "退出登录",
  signOutNote: "正在进行的会停下，最后一批请求仍可能扣费。会删掉这台电脑上存的 Key，并撤回数据使用的同意。要作废 Key，请到控制台的 API Key 页。",
  privacy: "隐私政策",
  lowBalance: (needed: string, have: string) => `余额 ${have}，这次最少要 ${needed}。`,

  errors: {
    network: "连不上 DataXAPI，请检查网络后再试。",
    unauthorized: "登录已失效，请重新登录。",
    insufficient_balance: "余额不够了。充值后可以从这里接着取。",
    key_budget_exceeded: "这把 Key 的花费上限用完了。到控制台调高上限，再接着取。",
    key_scope_denied: "这把 Key 没有这个接口的权限，请换一把，或重新登录。",
    account_suspended: "这个账户已停用，请联系 support@dataxapi.com。",
    not_found: "没有找到这个内容：可能已删除、设成了私密，或者链接不完整。",
    invalid_params: "这个链接读不出要的内容，请换成完整的网页链接再试。",
    request_not_served: "这条内容现在取不了。视频转文字支持 2 小时以内的视频。",
    capability_paused: "这一项正在维护，请稍后再试。",
    rate_limited: "请求太快了，或者同时进行的太多，稍等一会儿再接着取。",
    cost_cap_exceeded: "这个账户今天的额度用完了，明天再试。",
    uncharged_cost_limit: "这类内容今天试得太多了，明天再试。",
    result_expired: "结果只保留 24 小时，已经读不到了。请重新导出。",
    storage: "这台电脑存不下了，所以停在这里，没有再发请求。已取到的请先下载。",
    signed_out: "登录有变化，已经停下。",
    expired: "有一笔请求没有收到结果，时间隔得太久，已经不能再取，这次导出到此为止。已取到的可以下载；要剩下的内容，请重新开始一次导出。",
    unsure: "这一步还没有出结果，等一会儿再接着取。",
    declined: "比预计的长，你选了不转。",
    max_price_exceeded: "价格比你看到的高了，所以没有取。请点“做下一个”重新打开这个链接，看过新价格再开始。",
    over_most: "已经到了这次的花费上限，所以停在这里。",
    other: "这次没有取到结果，稍后再试一次。",
  } as { [code: string]: string },
  errorId: (id: string) => `请求号 ${id}`,
};

const en: typeof zh = {
  busyTitle: "In use in another window",
  busyText: "Close the panel in that window and this one will be ready.",

  kinds: { video: "video", note: "note", post: "post", article: "article", answer: "answer", question: "question", account: "profile", channel: "channel", column: "column", community: "community", product: "product", app: "app", business: "business", topic: "topic", book: "book or album", webpage: "web page" },
  is: (platform, kind) => `${platform} · ${kind}`,

  consentTitle: "What this extension uses",
  consent: [
    ["Address", "When you click the icon, it reads the address of the current page to tell a video from a profile or an article. It doesn't watch your other browsing."],
    ["Fetching", "When you click Start, it sends the link you see here, or the ID in it, to DataXAPI to fetch what you asked for. It doesn't read the page."],
    ["Sign-in", "Your DataXAPI key is stored in this browser, unencrypted, and used only to fetch and pay. On a shared computer, sign out when you finish."],
    ["Results", "Your last 10 exports are stored on this computer and deleted after 7 days. You can clear them at any time."],
  ],
  consentYes: "Agree and continue",
  consentMore: "Signing out withdraws this. See the ",

  linkLabel: "Link",
  linkHint: "Paste a link to a post, profile or article",
  usePage: "Use this page",
  noPage: "Open the page you want, then click the DataXAPI icon in the browser toolbar. Or paste its link above.",
  notLink: "That doesn't look like a link. Paste the full address, starting with http, or the whole share text.",
  privatePage: "Only your computer or network can open this address, so it can't be fetched.",
  cutLink: "This link is cut short. Copy the full address from the address bar.",
  unknownPage: "We know this site, but not this kind of page. Open a specific post, profile or article, then click the extension icon again.",
  shortNote: "A short link gives only the one item it points to. For a whole account, open its page and use the full address.",
  keepQuery: "Send the part after the question mark too (off by default; some pages show something else without it)",
  emptyTitle: "Open a page, then click the extension",
  emptyText: "Or paste a link above. The extension only sees the address. It doesn't read the page, and you don't need to sign in to the platform.",
  can: ["Export comments", "Export an account's posts", "Turn video into text", "Save articles as Markdown"],
  shortAsk: "A short link doesn't say what it points to. It is a:",
  notThisPlatform: "This page can be saved as Markdown. Comments, posts and transcripts work on a specific post or profile.",

  job: { comments: "Export comments", reviews: "Export reviews", posts: "Export posts", transcript: "Video to text", text: "Save as Markdown", transcripts: "Videos to text" },
  jobOfPosts: { question: "Export answers", community: "Export posts", column: "Export articles" },
  jobOfAuthor: "Export this account's posts",
  about: {
    comments: "Name, text, time, likes and reply count",
    reviews: "Rating, text and time",
    posts: "Title, link, publish time and engagement",
    postsText: "Title, link, publish time and engagement. Then pick videos to turn into text",
    transcript: "The full text, and the same split by time",
    text: "Title, author, text and picture links",
    textWeb: "The page's title and text",
  },
  howMany: "How many",
  items: (count) => n(count),
  which: "Which",
  withReplies: "Include replies",
  nested: "Replies included",
  firstReplies: "Only the first few replies to each comment",
  place: (region, lang) => `Reviews from ${region}${lang ? `, language ${lang}` : ""}`,
  choose: "Choose",
  chooseFirst: "Choose which ones first",
  checking: "Checking the price…",
  cost: (about, most) => (about === most ? `At most ${most}` : `About ${about}, at most ${most}`),
  costMinute: (_call, short, minute) => `At most ${short} up to 5 minutes. Longer videos add ${minute} a minute, and we ask you first`,
  start: "Start",
  paused: "Under maintenance. Please come back later",

  running: { open: "Opening the link…", list: "Fetching…", replies: "Fetching replies…", transcript: "Turning it into text…", long: "This is a long video. It usually takes a few minutes…", text: "Reading the text…", transcripts: "Turning videos into text…" },
  got: (count) => `${n(count)} so far`,
  gotReplies: (count) => `, ${n(count)} replies`,
  clipsDone: (done, all) => `${n(done)} of ${n(all)} done`,
  spentNow: (amount) => `${amount} charged`,
  stop: "Stop",
  stopping: "Stopping after this batch…",
  keepOpen: "Keep this panel open. Closing it stops the job. What you have is kept, and you can continue later.",

  done: "Done",
  halted: "Stopped",
  half: "Only part of it is here",
  missed: "Nothing came back",
  none: "Nothing to export",
  noneText: "There is nothing here to export. The page may have no comments or posts, or it may be private.",
  total: (count) => `${n(count)} in total`,
  totalReplies: (comments, replies) => `${n(comments)} comments, ${n(replies)} replies`,
  totalClips: (done, all) => `${n(done)} turned into text${all > done ? `, ${n(all - done)} not` : ""}`,
  balance: (amount) => `Balance ${amount}`,
  // What it cost: the one line of it, on the screen and in the files.
  bill: (charged, pending, over) => `Charged ${charged} for this${pending ? `, and up to ${pending} more is not confirmed${over ? "; you can check it under Calls in the console" : ""}` : ""}`,
  pending: (amount, over) => `A request was sent and no answer came back, so up to ${amount} is not confirmed.${over ? " You can check it here: " : " Continue checks it first, for free, and never pays twice for the same request."}`,
  short: {
    max_spend: (got, want) => `This reached the most it could cost, with ${got} of the ${want} you asked for.`,
    expired: (got, want) => `Too much time has passed to continue this list, with ${got} of the ${want} you asked for. To get the rest, export again.`,
    unfinished: (got, want) => `The list is not finished: ${got} of the ${want} you asked for.`,
    missing: (count) => `${count} were fetched but can't be read any more: results are kept for 24 hours.`,
    unread: (count) => `${count} were fetched but are not on this computer yet. Continue reads them, with no further charge.`,
    threads: (count, cut) => `${count} comments are missing some replies${cut ? ": this reached the most it could cost" : ""}.`,
    clips: (count) => `${count} videos were not turned into text.`,
  },
  keyLimit: "Change the key's limit",
  excel: "Download Excel",
  csv: "Download CSV",
  markdown: "Download Markdown",
  copy: "Copy for AI",
  copied: "Copied",
  copiedPart: (count) => `Copied the first ${n(count)}`,
  copyFailed: "Couldn't copy. Please download instead",
  goOn: "Continue",
  again: "Try again",
  back: "Back",
  another: "Do another",
  more: (count) => `${n(count)} more in the file`,
  preview: "Preview",
  prompt: {
    comments: "Above is a set of comments. What do people care about most, what do they praise and complain about, and which comments deserve a reply? Give me three suggestions I can act on.",
    reviews: "Above is a set of reviews. What are buyers happiest and unhappiest with, and which problems keep coming up? Give me three suggestions I can act on.",
    posts: "Above is a list of one account's posts. Which topics, title styles and posting times get the most engagement? Give me three suggestions I can act on.",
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

  recent: "Recent",
  recentNote: "Kept on this computer only, up to 10, for 7 days.",
  clear: "Clear",
  open: "Open",
  unfinished: "Unfinished",
  unsettled: "Charge not confirmed",

  signInTitle: "Sign in to start",
  signInText: "You need a DataXAPI account. You pay from its balance for what you use, and see the most a job can cost before it starts.",
  signIn: "Sign in to DataXAPI",
  enter: "Sign in",
  waiting: "Approve it on the page that just opened",
  waitingText: "That page shows the same check code. If the two match, click Approve and you will be signed in here.",
  waitingCli: "Where that page says “terminal” or “command line”, it means this extension.",
  code: "Check code",
  openAgain: "Open the page again",
  cancel: "Cancel",
  linkOver: "This sign-in has expired. Please start again.",
  haveKey: "Already have an API key?",
  keyHint: "Paste your API key",
  save: "Save",
  keySafe: "The key is stored in this browser only.",
  keyWrong: "This key doesn't work. It may be incomplete or disabled.",

  account: "Account",
  key: "Key",
  topUp: "Top up",
  usage: "Calls",
  signOut: "Sign out",
  signOutNote: "Anything running stops; its last requests may still be charged. This removes the key from this computer and withdraws your consent. To revoke the key, go to API keys in the console.",
  privacy: "Privacy policy",
  lowBalance: (needed, have) => `Your balance is ${have}. This needs at least ${needed}.`,

  errors: {
    network: "Can't reach DataXAPI. Check your connection and try again.",
    unauthorized: "Your sign-in is no longer valid. Please sign in again.",
    insufficient_balance: "Your balance has run out. Top up, then continue from here.",
    key_budget_exceeded: "This key has reached its spending limit. Raise it in the console, then continue.",
    key_scope_denied: "This key isn't allowed to do this. Use another key or sign in again.",
    account_suspended: "This account is suspended. Please write to support@dataxapi.com.",
    not_found: "Not found. It may be deleted or private, or the link may be incomplete.",
    invalid_params: "This link doesn't lead to what was asked for. Try the full link from the address bar.",
    request_not_served: "This can't be fetched right now. Video to text takes videos of up to 2 hours.",
    capability_paused: "This is under maintenance. Please try again later.",
    rate_limited: "Too many requests at once. Wait a little, then continue.",
    cost_cap_exceeded: "This account has used up today's allowance. Try again tomorrow.",
    uncharged_cost_limit: "Too many attempts at this today. Try again tomorrow.",
    result_expired: "Results are kept for 24 hours and this one is gone. Please export again.",
    storage: "This computer has no room left, so it stopped here and sent nothing more. Download what you have first.",
    signed_out: "The sign-in changed, so this stopped.",
    expired: "A request got no answer, and too much time has passed to ask for it again, so this export ends here. You can download what you have. To get the rest, start a new export.",
    unsure: "This step has no result yet. Wait a little, then continue.",
    declined: "Longer than expected; you chose not to.",
    max_price_exceeded: "The price is now higher than the one you saw, so nothing was fetched. Click “Do another”, open the link again and check the new price.",
    over_most: "This reached the most it could cost, so it stopped here.",
    other: "Nothing came back this time. Please try again shortly.",
  },
  errorId: (id) => `Request ${id}`,
};

export type Words = typeof zh;
export const TEXT: { readonly [lang in Lang]: Words } = { zh, en };

// An error in the reader's words: the service's own where it says why (deleted, private, nobody speaks), else ours.
export function sayError(lang: Lang, error: ApiErrorBody | { code: string }): string {
  const { why, message, message_zh: chinese } = error as ApiErrorBody;
  if (why && why !== "job_gone" && (lang === "zh" ? chinese : message)) return `${(lang === "zh" ? chinese : message)!.replace(/[。.]$/, "")}${lang === "zh" ? "。" : "."}`;
  const { errors } = TEXT[lang];
  return errors[error.code] ?? errors.other!;
}

// What it cost, and what of that is not confirmed.
const pendingOf = (job: Job): string | null => (heldOf(job) > 0 ? money(heldOf(job)) : null);
export const sayBill = (lang: Lang, job: Job): string => TEXT[lang].bill(money(spentOf(job)), pendingOf(job), job.state === "done");
export const sayPending = (lang: Lang, job: Job): string | null => (pendingOf(job) ? TEXT[lang].pending(pendingOf(job)!, job.state === "done") : null);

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
