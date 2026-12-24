// THE table of what the extension does on which page: a platform a row, a kind of page a line of it. A line says
// which addresses are that kind of page and which endpoint does each of the jobs there. Nothing else in the extension
// names a platform: recognising a page (recognise.ts), pricing a job (plan.ts), running it (run.ts) and the words on
// the screen all read this. Adding a platform is adding its row; test/platforms.test.ts holds every row to the
// definitions (the endpoint is on sale, it takes what the address gives, the example link is one the service reads).
//
// How an address is read: `on(hosts, path)`. The named groups of the path (and of `query`) are the endpoint's own
// parameters, so an address is taken apart into an ID and only that ID is sent. Where an endpoint takes the page's
// link instead, `url` writes it again from the parts, so a session's tokens in the address bar never go along.

export interface Text {
  zh: string;
  en: string;
}
export type Params = { [name: string]: string };

export interface Address {
  hosts: readonly string[];
  path: RegExp;
  // Query keys that have to be there, each a pattern whose named groups are read like the path's.
  query?: { readonly [key: string]: RegExp };
  // Query keys that may be there, read the same way.
  maybe?: { readonly [key: string]: RegExp };
  url?: (parts: Params) => string;
}
const on = (hosts: string, path: RegExp, more: Omit<Address, "hosts" | "path"> = {}): Address => ({ hosts: hosts.split(" "), path, ...more });

// What a page is, for the words on the screen.
export type PageKind = "video" | "note" | "post" | "article" | "answer" | "question" | "account" | "channel" | "column" | "community" | "product" | "app" | "business" | "topic" | "book" | "webpage";

// One list of an account's posts: the endpoint, what is fixed about it, and its name where a page has several.
export interface PostList {
  list: string;
  with?: Params;
  name?: Text;
  // The page's own tab that shows this list, by the address: it is the one chosen to begin with.
  tab?: RegExp;
  // Every post of it is a video, though the list does not say so of each.
  videos?: true;
  // Its posts' IDs are not what the transcript endpoint takes: none is offered for text.
  noWords?: true;
}

export interface Page {
  is: PageKind;
  at: readonly Address[];
  // A link of this kind, for the hint and the tests.
  example: string;
  // Export the comments; `replies` gets the replies of one (asked by the comment's `by`, its ID unless said).
  // `nested`: the list already carries the replies.
  // `first`: the replies endpoint gives the first ones only.
  comments?: { list: string; replies?: string; by?: "id" | "ext.replies_token"; nested?: true; first?: true };
  reviews?: { list: string };
  // Export an account's (a community's, a question's) posts, and what turns one of its videos into text.
  // `tabs`: addresses of tabs that are none of the lists; which one is meant is then the person's to say.
  posts?: { lists: readonly PostList[]; transcript?: string; tabs?: RegExp };
  transcript?: string;
  // Save the page's own text as Markdown.
  text?: string;
  // The endpoint that reads the page's link, asked first where a job needs what the link does not say: the post's own
  // ID, or whose it is (`author`: the lists of its account).
  opens?: string;
  author?: { lists: readonly PostList[]; transcript?: string };
  // What this very address must not be offered: the endpoint would give something else than the page shows.
  without?: (url: URL) => readonly ("transcript" | "text" | "comments")[];
}

export interface Platform {
  id: string;
  name: Text;
  pages: readonly Page[];
  // The app's short links: they say neither what they name nor which, so the person says which (of the pages whose
  // endpoints take a link), and the service opens the link.
  short?: readonly Address[];
  // Pages of the platform whose address does not name what an endpoint needs, and what to do instead.
  hints?: readonly { at: Address; say: Text }[];
}

const ID = "(?<id>\\d{6,24})";
const HEX = "(?<id>[0-9a-f]{24})";
const re = (text: string, flags = ""): RegExp => new RegExp(text, flags);

const name = (zh: string, en: string): Text => ({ zh, en });
const VIDEOS = name("视频", "Videos");

export const PLATFORMS: readonly Platform[] = [
  {
    id: "douyin",
    name: name("抖音", "Douyin"),
    pages: [
      {
        is: "video",
        at: [
          on("www.douyin.com douyin.com", re(`^/video/${ID}`)),
          on("www.douyin.com douyin.com", /./, { query: { modal_id: re(`^${ID}$`) } }),
          on("www.douyin.com douyin.com", /^\/user\//, { query: { vid: re(`^${ID}$`) } }),
          on("m.douyin.com www.iesdouyin.com iesdouyin.com", re(`^/share/video/${ID}`)),
        ],
        example: "https://www.douyin.com/video/7694940173372575014",
        comments: { list: "douyin.videos.comments.list", replies: "douyin.comments.replies.list" },
        transcript: "douyin.videos.transcript.get",
        text: "douyin.videos.get",
      },
      {
        is: "note",
        at: [on("www.douyin.com douyin.com", re(`^/note/${ID}`)), on("m.douyin.com www.iesdouyin.com iesdouyin.com", re(`^/share/note/${ID}`))],
        example: "https://www.douyin.com/note/7694940173372575014",
        comments: { list: "douyin.videos.comments.list", replies: "douyin.comments.replies.list" },
        text: "douyin.videos.get",
      },
      {
        is: "account",
        at: [on("www.douyin.com douyin.com", /^\/user\/(?<id>MS4w[\w.-]{20,})/), on("m.douyin.com www.iesdouyin.com iesdouyin.com", /^\/share\/user\/(?<id>MS4w[\w.-]{20,})/)],
        example: "https://www.douyin.com/user/MS4wLjABAAAAZ0aPDJzFhBrs0q3wVsp2a9WWrBuAUMsVyygoaO0bCw8",
        posts: { lists: [{ list: "douyin.users.videos.list" }], transcript: "douyin.videos.transcript.get" },
      },
      {
        is: "product",
        at: [on("haohuo.jinritemai.com", /./, { query: { id: /^(?<id>\d{15,20})$/ } })],
        example: "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3846910479511454147",
        reviews: { list: "douyin.shop.products.reviews.list" },
      },
    ],
    short: [on("v.douyin.com", /^\/[\w-]{4,}\/?/)],
  },
  {
    id: "xiaohongshu",
    name: name("小红书", "RedNote (Xiaohongshu)"),
    pages: [
      {
        is: "note",
        at: [on("www.xiaohongshu.com xiaohongshu.com", re(`^/(?:explore|discovery/item)/${HEX}`)), on("www.xiaohongshu.com xiaohongshu.com", re(`^/user/profile/[0-9a-f]{24}/${HEX}`))],
        example: "https://www.xiaohongshu.com/explore/6ac76250000000000a021233",
        comments: { list: "xiaohongshu.notes.comments.list", replies: "xiaohongshu.comments.replies.list" },
        transcript: "xiaohongshu.videos.transcript.get",
        text: "xiaohongshu.notes.get",
      },
      {
        is: "account",
        at: [on("www.xiaohongshu.com xiaohongshu.com", re(`^/user/profile/${HEX}/?$`))],
        example: "https://www.xiaohongshu.com/user/profile/63bed214000000002702b862",
        posts: { lists: [{ list: "xiaohongshu.users.notes.list" }], transcript: "xiaohongshu.videos.transcript.get" },
      },
      {
        is: "product",
        at: [on("www.xiaohongshu.com xiaohongshu.com", re(`^/goods-detail/${HEX}`))],
        example: "https://www.xiaohongshu.com/goods-detail/67bc0378a2e72600153d3ed1",
        reviews: { list: "xiaohongshu.shop.products.reviews.list" },
      },
    ],
    short: [on("xhslink.com xhslink.cn", /^\/[\w/-]{3,}/)],
  },
  {
    id: "bilibili",
    name: name("B 站", "Bilibili"),
    pages: [
      {
        is: "video",
        at: [
          on("www.bilibili.com m.bilibili.com bilibili.com", /^\/video\/(?<id>BV1[A-Za-z0-9]{9})/),
          on("www.bilibili.com m.bilibili.com bilibili.com", /^\/video\/av(?<n>\d+)/i, { url: ({ n }) => `https://www.bilibili.com/video/av${n}` }),
        ],
        example: "https://www.bilibili.com/video/BV1ECeJ65EZS",
        comments: { list: "bilibili.videos.comments.list", replies: "bilibili.comments.replies.list" },
        transcript: "bilibili.videos.transcript.get",
        text: "bilibili.videos.get",
        opens: "bilibili.videos.get",
        // The endpoint gives a video's first part whatever part is open.
        without: (url) => (Number(url.searchParams.get("p") ?? 1) > 1 ? ["transcript"] : []),
      },
      {
        is: "account",
        at: [on("space.bilibili.com", /^\/(?<id>[1-9]\d{0,15})(?:\/|$)/), on("m.bilibili.com", /^\/space\/(?<id>[1-9]\d{0,15})/)],
        example: "https://space.bilibili.com/8047632",
        posts: { lists: [{ list: "bilibili.users.videos.list", name: VIDEOS, videos: true }, { list: "bilibili.users.posts.list", name: name("动态", "Updates"), tab: /\/dynamic/, noWords: true }], transcript: "bilibili.videos.transcript.get", tabs: /\/(article|channel|lists|favlist|bangumi|relation)/ },
      },
    ],
    short: [on("b23.tv", /^\/\w{4,}/)],
  },
  {
    id: "wechat_mp",
    name: name("公众号", "WeChat Official Accounts"),
    pages: [
      {
        is: "article",
        at: [
          on("mp.weixin.qq.com", /^\/s\/?$/, {
            query: { __biz: /^(?<biz>[A-Za-z0-9+/]+={0,2})$/, mid: /^(?<mid>\d+)$/, idx: /^(?<idx>\d+)$/, sn: /^(?<sn>[0-9a-f]{32})$/ },
            url: ({ biz, mid, idx, sn }) => `https://mp.weixin.qq.com/s?__biz=${biz}&mid=${mid}&idx=${idx}&sn=${sn}`,
          }),
          on("mp.weixin.qq.com", /^\/s\/(?<code>[\w-]{10,})/, { url: ({ code }) => `https://mp.weixin.qq.com/s/${code}` }),
        ],
        example: "https://mp.weixin.qq.com/s/TSNQKkRpN1qbKsT7BvzqIw",
        comments: { list: "wechat_mp.articles.comments.list", replies: "wechat_mp.comments.replies.list", first: true },
        text: "wechat_mp.articles.get",
        opens: "wechat_mp.articles.get",
        author: {
          lists: [
            { list: "wechat_mp.accounts.articles.list", name: name("文章", "Articles") },
            { list: "wechat_mp.accounts.articles.list", with: { tab: "videos" }, name: VIDEOS },
            { list: "wechat_mp.accounts.articles.list", with: { tab: "images" }, name: name("贴图", "Pictures") },
          ],
        },
      },
    ],
  },
  {
    id: "wechat_channels",
    name: name("视频号", "WeChat Channels"),
    pages: [
      {
        is: "video",
        at: [on("weixin.qq.com", /^\/sph\/(?<code>\w{6,})/, { url: ({ code }) => `https://weixin.qq.com/sph/${code}` })],
        example: "https://weixin.qq.com/sph/ABgJVPnSSu",
        comments: { list: "wechat_channels.videos.comments.list" },
        transcript: "wechat_channels.videos.transcript.get",
        text: "wechat_channels.videos.get",
        opens: "wechat_channels.videos.get",
        author: { lists: [{ list: "wechat_channels.users.videos.list", videos: true }], transcript: "wechat_channels.videos.transcript.get" },
      },
    ],
  },
  {
    id: "kuaishou",
    name: name("快手", "Kuaishou"),
    pages: [
      {
        is: "video",
        at: [on("www.kuaishou.com kuaishou.com", /^\/short-video\/(?<id>3x[a-z0-9]{8,})/), on("v.m.chenzhongtech.com", /^\/fw\/photo\/(?<id>3x[a-z0-9]{8,})/)],
        example: "https://www.kuaishou.com/short-video/3x5pf8ia4zc76tc",
        comments: { list: "kuaishou.videos.comments.list" },
        transcript: "kuaishou.videos.transcript.get",
        text: "kuaishou.videos.get",
        opens: "kuaishou.videos.get",
        author: { lists: [{ list: "kuaishou.users.videos.list", videos: true }], transcript: "kuaishou.videos.transcript.get" },
      },
    ],
    short: [on("v.kuaishou.com", /^\/\w{4,}/)],
    hints: [
      {
        at: on("www.kuaishou.com kuaishou.com", /^\/profile\//),
        say: name("快手主页的网址里没有账号编号。打开这个账号的任意一条视频再点插件，就能导出它的作品。", "A Kuaishou profile's address doesn't carry the account's number. Open any video of this account and click the extension there to export its videos."),
      },
    ],
  },
  {
    id: "weibo",
    name: name("微博", "Weibo"),
    pages: [
      {
        is: "post",
        at: [
          on("m.weibo.cn weibo.com www.weibo.com", /^\/(?:detail|status)\/(?<id>\d{10,20})/),
          on("m.weibo.cn", /^\/status\/(?<code>[A-Za-z0-9]{9})\/?$/, { url: ({ code }) => `https://m.weibo.cn/status/${code}` }),
          on("weibo.com www.weibo.com", /^\/(?<uid>\d{5,12})\/(?<code>[A-Za-z0-9]{9}|\d{16})\/?$/, { url: ({ uid, code }) => `https://weibo.com/${uid}/${code}` }),
        ],
        example: "https://m.weibo.cn/detail/5352434046339577",
        comments: { list: "weibo.posts.comments.list", replies: "weibo.comments.replies.list" },
        transcript: "weibo.posts.transcript.get",
        text: "weibo.posts.get",
      },
      {
        is: "account",
        at: [on("weibo.com www.weibo.com m.weibo.cn", /^\/(?:u|profile)\/(?<id>\d{5,12})/), on("weibo.com www.weibo.com", /^\/(?<id>\d{5,12})\/?$/)],
        example: "https://weibo.com/u/2803301701",
        posts: { lists: [{ list: "weibo.users.posts.list" }], transcript: "weibo.posts.transcript.get" },
      },
    ],
  },
  // Not offered, and said so: a link of it is not read as any web page, which would be its sign-in wall.
  {
    id: "zhihu",
    name: name("知乎", "Zhihu"),
    pages: [],
    hints: [{ at: on("www.zhihu.com zhihu.com zhuanlan.zhihu.com", /^\//), say: name("知乎的内容这里暂时取不了。", "Zhihu can't be fetched here for now.") }],
  },
  {
    id: "toutiao",
    name: name("今日头条", "Toutiao"),
    pages: [
      {
        is: "article",
        at: [on("www.toutiao.com m.toutiao.com toutiao.com", /^\/(?:article\/|video\/|w\/|a|i)(?<id>\d{15,20})/)],
        example: "https://www.toutiao.com/article/7717824672619954731/",
        comments: { list: "toutiao.posts.comments.list", replies: "toutiao.comments.replies.list" },
        text: "toutiao.posts.get",
      },
      { is: "account", at: [on("www.toutiao.com toutiao.com", /^\/c\/user\/(?<id>\d{5,20})/)], example: "https://www.toutiao.com/c/user/5954781019/", posts: { lists: [{ list: "toutiao.users.posts.list" }] } },
    ],
  },
  {
    id: "youtube",
    name: name("YouTube", "YouTube"),
    pages: [
      {
        is: "video",
        at: [
          on("www.youtube.com m.youtube.com youtube.com", /^\/watch/, { query: { v: /^(?<id>[\w-]{11})$/ } }),
          on("www.youtube.com m.youtube.com youtube.com", /^\/(?:shorts|live|embed)\/(?<id>[\w-]{11})/),
          on("youtu.be", /^\/(?<id>[\w-]{11})/),
        ],
        example: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        comments: { list: "youtube.videos.comments.list", replies: "youtube.comments.replies.list", by: "ext.replies_token" },
        transcript: "youtube.videos.transcript.get",
        text: "youtube.videos.get",
      },
      { is: "post", at: [on("www.youtube.com m.youtube.com youtube.com", /^\/post\/(?<id>Ug[\w-]{20,})/)], example: "https://www.youtube.com/post/UgkxYEgmAc4YqqFhbP9FnxTlU0LxEi2TRKNT", text: "youtube.posts.get" },
      {
        is: "channel",
        at: [on("www.youtube.com m.youtube.com youtube.com", /^\/@(?<username>[^/]+)/), on("www.youtube.com m.youtube.com youtube.com", /^\/channel\/(?<id>UC[\w-]{22})/)],
        example: "https://www.youtube.com/@NASA",
        posts: {
          lists: [
            { list: "youtube.channels.videos.list", name: VIDEOS, videos: true },
            { list: "youtube.channels.videos.list", with: { type: "short" }, name: name("Shorts", "Shorts"), tab: /\/shorts\b/, videos: true },
            { list: "youtube.channels.posts.list", name: name("社区帖子", "Community posts"), tab: /\/(posts|community)\b/, noWords: true },
          ],
          tabs: /\/(streams|live|playlists|podcasts|releases|courses|store|search)\b/,
          transcript: "youtube.videos.transcript.get",
        },
      },
    ],
  },
  {
    id: "tiktok",
    name: name("TikTok", "TikTok"),
    pages: [
      {
        is: "post",
        at: [on("www.tiktok.com m.tiktok.com tiktok.com", re(`^/@[^/]*/photo/${ID}`))],
        example: "https://www.tiktok.com/@nasa/photo/7665840565958872333",
        comments: { list: "tiktok.videos.comments.list", replies: "tiktok.comments.replies.list" },
        text: "tiktok.videos.get",
      },
      {
        is: "video",
        at: [on("www.tiktok.com m.tiktok.com tiktok.com", re(`^/@[^/]*/video/${ID}`))],
        example: "https://www.tiktok.com/@nasa/video/7665840565958872333",
        comments: { list: "tiktok.videos.comments.list", replies: "tiktok.comments.replies.list" },
        transcript: "tiktok.videos.transcript.get",
        text: "tiktok.videos.get",
      },
      {
        is: "product",
        at: [on("www.tiktok.com shop.tiktok.com", /^\/(?:[a-z]{2}\/)?(?:shop\/)?(?:pdp|view\/product)\/(?:[^/]+\/)?(?<id>\d{15,20})/)],
        example: "https://www.tiktok.com/shop/pdp/1732488007561286228",
        reviews: { list: "tiktok.shop.products.reviews.list" },
      },
      { is: "account", at: [on("www.tiktok.com m.tiktok.com tiktok.com", /^\/@(?<username>[\w.]{2,64})\/?$/)], example: "https://www.tiktok.com/@nasa", posts: { lists: [{ list: "tiktok.users.videos.list" }], transcript: "tiktok.videos.transcript.get" } },
    ],
    short: [on("vm.tiktok.com vt.tiktok.com", /^\/\w{4,}/), on("www.tiktok.com", /^\/t\/\w{4,}/)],
  },
  {
    id: "instagram",
    name: name("Instagram", "Instagram"),
    pages: [
      {
        is: "post",
        at: [on("www.instagram.com instagram.com", /^\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/(?<id>[\w-]{5,})/)],
        example: "https://www.instagram.com/p/DeCPVhERA8e/",
        comments: { list: "instagram.posts.comments.list" },
        transcript: "instagram.posts.transcript.get",
        text: "instagram.posts.get",
      },
      {
        is: "account",
        at: [on("www.instagram.com instagram.com", /^\/(?!(?:p|reel|reels|tv|explore|stories|direct|accounts|about|legal)(?:\/|$))(?<username>[\w.]{1,30})(?:\/(?:reels|tagged)?)?\/?$/)],
        example: "https://www.instagram.com/nasa/",
        posts: { lists: [{ list: "instagram.users.posts.list", name: name("全部帖子", "All posts") }, { list: "instagram.users.posts.list", with: { type: "reel" }, name: name("只要 Reels", "Reels only"), tab: /\/reels/ }], transcript: "instagram.posts.transcript.get", tabs: /\/tagged/ },
      },
    ],
  },
  {
    id: "x",
    name: name("X（推特）", "X (Twitter)"),
    pages: [
      { is: "article", at: [on("x.com www.x.com twitter.com", re(`^/(?:i|\\w+)/article/${ID}`))], example: "https://x.com/i/article/1905545699552375179", text: "x.posts.article.get" },
      {
        is: "post",
        at: [on("x.com www.x.com twitter.com www.twitter.com mobile.twitter.com", re(`^/(?:i/web|i|\\w+)/status/${ID}`))],
        example: "https://x.com/NASA/status/2108198226532708497",
        comments: { list: "x.posts.replies.list" },
        transcript: "x.posts.transcript.get",
        text: "x.posts.get",
      },
      {
        is: "account",
        at: [on("x.com www.x.com twitter.com www.twitter.com mobile.twitter.com", /^\/(?!(?:home|explore|search|notifications|messages|settings|compose|i|login|tos|privacy|jobs)(?:\/|$))(?<username>\w{1,15})(?:\/(?:with_replies|media|highlights|articles))?\/?$/)],
        example: "https://x.com/NASA",
        posts: { lists: [{ list: "x.users.posts.list", name: name("帖子", "Posts") }, { list: "x.users.posts.list", with: { tab: "replies" }, name: name("回复", "Replies"), tab: /\/with_replies/ }, { list: "x.users.posts.list", with: { tab: "media" }, name: name("媒体", "Media"), tab: /\/media/ }], transcript: "x.posts.transcript.get", tabs: /\/(highlights|articles)/ },
      },
    ],
  },
  {
    id: "threads",
    name: name("Threads", "Threads"),
    pages: [
      { is: "post", at: [on("www.threads.com www.threads.net threads.com threads.net", /^\/(?:@[\w.]+\/post|t)\/(?<id>[\w-]{5,})/)], example: "https://www.threads.com/t/Dc3vb5DES3i", text: "threads.posts.get" },
    ],
    // Its accounts' posts are not offered.
    hints: [{ at: on("www.threads.com www.threads.net threads.com threads.net", /^\/@[\w.]{1,30}\/?$/), say: name("Threads 账号的作品这里暂时取不了。可以打开单条帖子，存成 Markdown。", "A Threads account's posts can't be fetched here for now. Open a single post to save it as Markdown.") }],
  },
  {
    id: "facebook",
    name: name("Facebook", "Facebook"),
    pages: [
      {
        is: "post",
        at: [
          on("www.facebook.com m.facebook.com web.facebook.com facebook.com", /^\/reel\/(?<n>\d{6,24})/, { url: ({ n }) => `https://www.facebook.com/reel/${n}` }),
          on("www.facebook.com m.facebook.com web.facebook.com facebook.com", /^\/(?<page>[\w.]+)\/posts\/(?<rest>[\w%./-]+?)\/?$/, { url: ({ page, rest }) => `https://www.facebook.com/${page}/posts/${rest}` }),
        ],
        example: "https://www.facebook.com/reel/2166091230582141",
        comments: { list: "facebook.posts.comments.list" },
        transcript: "facebook.posts.transcript.get",
        text: "facebook.posts.get",
        opens: "facebook.posts.get",
      },
      { is: "community", at: [on("www.facebook.com m.facebook.com web.facebook.com facebook.com", /^\/groups\/(?<id>[A-Za-z0-9.]{2,100})\/?$/)], example: "https://www.facebook.com/groups/reactjsdevelopers", posts: { lists: [{ list: "facebook.groups.posts.list" }] } },
      {
        is: "account",
        at: [
          on("www.facebook.com m.facebook.com web.facebook.com facebook.com", /^\/profile\.php/, { query: { id: re(`^${ID}$`) } }),
          on("www.facebook.com m.facebook.com web.facebook.com facebook.com", /^\/(?!(?:profile\.php|people|pages|groups|events|reel|watch|share|permalink\.php|story\.php|photo|photo\.php|login|hashtag|marketplace|gaming|p|home\.php|friends|notifications|messages|settings|bookmarks)(?:\/|$))(?<username>[A-Za-z0-9.]{2,})\/?$/i),
        ],
        example: "https://www.facebook.com/NASA",
        posts: { lists: [{ list: "facebook.pages.posts.list" }], transcript: "facebook.posts.transcript.get" },
      },
    ],
  },
  {
    id: "linkedin",
    name: name("LinkedIn", "LinkedIn"),
    pages: [
      {
        is: "post",
        at: [
          on("*.linkedin.com linkedin.com", /^\/posts\/(?<slug>[^/]*activity-\d+-[\w-]+)/, { url: ({ slug }) => `https://www.linkedin.com/posts/${slug}` }),
          on("*.linkedin.com linkedin.com", /^\/feed\/update\/urn:li:activity:(?<id>\d{10,24})/),
        ],
        example: "https://www.linkedin.com/posts/nasa_on-thursday-oct-15-the-members-of-crew-activity-7514400676702195712-09H5",
        comments: { list: "linkedin.posts.comments.list" },
        transcript: "linkedin.posts.transcript.get",
        text: "linkedin.posts.get",
      },
      { is: "channel", at: [on("*.linkedin.com linkedin.com", /^\/company\/(?<username>[^/?]+)/)], example: "https://www.linkedin.com/company/unesco", posts: { lists: [{ list: "linkedin.companies.posts.list" }] } },
      { is: "account", at: [on("*.linkedin.com linkedin.com", /^\/in\/(?<username>[^/?]+)/)], example: "https://www.linkedin.com/in/satyanadella", posts: { lists: [{ list: "linkedin.users.posts.list" }] } },
    ],
  },
  {
    id: "reddit",
    name: name("Reddit", "Reddit"),
    pages: [
      {
        is: "post",
        at: [
          on("www.reddit.com old.reddit.com new.reddit.com m.reddit.com reddit.com", /^\/(?:r\/\w+\/)?comments\/(?<code>[a-z0-9]{4,12})/i, { url: ({ code }) => `https://www.reddit.com/comments/${code}/` }),
          on("redd.it", /^\/(?<code>[a-z0-9]{4,12})\/?$/i, { url: ({ code }) => `https://www.reddit.com/comments/${code}/` }),
        ],
        example: "https://www.reddit.com/r/nasa/comments/1nnrvkr/",
        comments: { list: "reddit.posts.comments.list", nested: true },
        transcript: "reddit.posts.transcript.get",
        text: "reddit.posts.get",
      },
      {
        is: "community",
        at: [on("www.reddit.com old.reddit.com new.reddit.com m.reddit.com reddit.com", /^\/r\/(?<id>\w{2,21})(?:\/(?:hot|new|top|rising|best))?\/?$/)],
        example: "https://www.reddit.com/r/nasa/",
        posts: { lists: [{ list: "reddit.subreddits.posts.list", name: name("热门", "Hot") }, { list: "reddit.subreddits.posts.list", with: { sort: "latest" }, name: name("最新", "New"), tab: /\/new\b/ }, { list: "reddit.subreddits.posts.list", with: { sort: "popular", window: "all" }, name: name("历史最高分", "Top of all time"), tab: /\/top\b.*[?&]t=all\b/ }], tabs: /\/(top|rising|best)\b/ },
      },
      { is: "account", at: [on("www.reddit.com old.reddit.com new.reddit.com m.reddit.com reddit.com", /^\/(?:user|u)\/(?<username>[\w-]{3,20})/)], example: "https://www.reddit.com/user/nasa/", posts: { lists: [{ list: "reddit.users.posts.list" }] } },
    ],
    short: [on("www.reddit.com reddit.com", /^\/r\/\w+\/s\/\w+/)],
  },
  {
    id: "telegram",
    name: name("Telegram", "Telegram"),
    pages: [
      { is: "post", at: [on("t.me telegram.me", /^\/(?:s\/)?(?<channel>[A-Za-z]\w{3,31})\/(?<number>[1-9]\d*)\/?$/, { url: ({ channel, number }) => `https://t.me/${channel}/${number}` })], example: "https://t.me/telegram/401", text: "telegram.messages.get" },
      { is: "channel", at: [on("t.me telegram.me", /^\/(?:s\/)?(?!(?:joinchat|addstickers|share|proxy)(?:\/|$))(?<username>[A-Za-z]\w{3,31})\/?$/)], example: "https://t.me/s/telegram", posts: { lists: [{ list: "telegram.channels.messages.list" }] } },
    ],
  },
  {
    id: "douban",
    name: name("豆瓣", "Douban"),
    pages: [
      { is: "book", at: [on("book.douban.com music.douban.com", /^\/subject\/(?<n>\d+)/)], example: "https://book.douban.com/subject/2567698/", reviews: { list: "douban.subjects.comments.list" } },
      { is: "topic", at: [on("www.douban.com", /^\/group\/topic\/(?<n>\d+)/, { url: ({ n }) => `https://www.douban.com/group/topic/${n}/` })], example: "https://www.douban.com/group/topic/495209798/", comments: { list: "douban.topics.comments.list" } },
    ],
  },
  // Reviews: the same table and the same run as comments, on what is sold or rated.
  { id: "amazon", name: name("亚马逊（美国站）", "Amazon (US)"), pages: [{ is: "product", at: [on("www.amazon.com amazon.com", /^\/(?:[^/]+\/)?(?:dp|gp\/product|product-reviews)\/(?<id>[A-Z0-9]{10})/)], example: "https://www.amazon.com/dp/B004YAVF8I", reviews: { list: "amazon.products.reviews.list" } }] },
  { id: "aliexpress", name: name("速卖通", "AliExpress"), pages: [{ is: "product", at: [on("*.aliexpress.com *.aliexpress.us", /^\/item\/(?:[^/]+\/)?(?<id>\d{8,20})\.html/)], example: "https://www.aliexpress.com/item/1005012807901308.html", reviews: { list: "aliexpress.products.reviews.list" } }] },
  { id: "jd", name: name("京东", "JD.com"), pages: [{ is: "product", at: [on("item.jd.com", /^\/(?<id>\d{4,20})\.html/), on("item.m.jd.com", /^\/product\/(?<id>\d{4,20})\.html/)], example: "https://item.jd.com/100031736972.html", reviews: { list: "jd.products.reviews.list" } }] },
  { id: "alibaba_1688", name: name("1688", "1688"), pages: [{ is: "product", at: [on("detail.1688.com m.1688.com", /^\/offer\/(?<id>\d{8,20})\.html/)], example: "https://detail.1688.com/offer/802770001495.html", reviews: { list: "alibaba_1688.products.reviews.list" } }] },
  { id: "app_store", name: name("App Store", "App Store"), pages: [{ is: "app", at: [on("apps.apple.com", /^\/(?<region>[a-z]{2})\/app\/(?:[^/]+\/)?id(?<id>\d{6,12})/)], example: "https://apps.apple.com/us/app/whatsapp-messenger/id310633997", reviews: { list: "app_store.apps.reviews.list" } }] },
  {
    id: "google_play",
    name: name("Google Play", "Google Play"),
    pages: [
      {
        is: "app",
        at: [on("play.google.com", /^\/store\/apps\/details/, { query: { id: /^(?<id>[\w.]+)$/ }, maybe: { gl: /^(?<region>[A-Za-z]{2})/, hl: /^(?<lang>[A-Za-z]{2})/ } })],
        example: "https://play.google.com/store/apps/details?id=com.android.chrome",
        reviews: { list: "google_play.apps.reviews.list" },
      },
    ],
  },
  { id: "trustpilot", name: name("Trustpilot", "Trustpilot"), pages: [{ is: "business", at: [on("*.trustpilot.com", /^\/review\/(?<domain>[a-z0-9.-]+\.[a-z]{2,})/i)], example: "https://www.trustpilot.com/review/www.airbnb.com", reviews: { list: "trustpilot.companies.reviews.list" } }] },
  { id: "airbnb", name: name("Airbnb", "Airbnb"), pages: [{ is: "business", at: [on("www.airbnb.com www.airbnb.cn www.airbnb.co.uk www.airbnb.ca www.airbnb.com.au www.airbnb.fr www.airbnb.de www.airbnb.es www.airbnb.it www.airbnb.jp www.airbnb.co.kr www.airbnb.com.sg", /^\/rooms\/(?:plus\/)?(?<id>\d{4,20})/)], example: "https://www.airbnb.com/rooms/20669368", reviews: { list: "airbnb.listings.reviews.list" } }] },
  {
    id: "tripadvisor",
    name: name("Tripadvisor", "Tripadvisor"),
    pages: [{ is: "business", at: [on("www.tripadvisor.com", /^\/(?<page>[A-Za-z]+_Review-g\d+-d\d+-Reviews-[\w.%-]+\.html)/, { url: ({ page }) => `https://www.tripadvisor.com/${page}` })], example: "https://www.tripadvisor.com/Hotel_Review-g60763-d93450-Reviews-Hotel.html", reviews: { list: "tripadvisor.places.reviews.list" } }],
  },
];

// Any other public page: its text as Markdown, by the endpoint that reads a web page.
export const WEB = { id: "web", name: name("网页", "Web page"), text: "web.pages.get" } as const;

// What an endpoint needs that an address may not say: said here once, for every page that lacks it.
export const FILLED: { readonly [capability: string]: Params } = {
  "google_play.apps.reviews.list": { region: "us", lang: "en" },
};

// Every endpoint the extension may call: what the build writes prices of.
export function capabilitiesOf(platforms: readonly Platform[] = PLATFORMS): string[] {
  const all = new Set<string>([WEB.text]);
  for (const { pages } of platforms) {
    for (const page of pages) {
      const lists = [...(page.posts?.lists ?? []), ...(page.author?.lists ?? [])].map((each) => each.list);
      for (const id of [page.comments?.list, page.comments?.replies, page.reviews?.list, page.transcript, page.text, page.opens, page.posts?.transcript, page.author?.transcript, ...lists]) if (id) all.add(id);
    }
  }
  return [...all].sort();
}
