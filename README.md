# 怎么把小红书、抖音、B站的评论和笔记导出成 Excel？装个浏览器插件，打开网页点一下

打开一条视频或一篇笔记，点一下插件图标，在侧边栏里导出评论，把视频转成文字。打开博主主页，导出他的全部笔记或视频。打开搜索页，导出这个关键词的搜索结果。结果存成 Excel、CSV，或者直接贴进飞书表格。

支持抖音、小红书、B 站、公众号、视频号、快手、微博、TikTok、YouTube、Instagram、X、Reddit 等 28 个平台。不用登录这些平台，不用 Cookie。数据由 [DataXAPI](https://dataxapi.com/zh/?ref=gh-comment-exporter-extension) 取回，按次付费：抖音 100 条评论约 $0.01，失败不收费。

**不注册也能先用**：点“免费导出”，会打开网页并填好链接。抖音、B 站评论前 100 条，小红书评论前 20 条，每天次数有限。

[下载插件](https://github.com/data-x-api/comment-exporter-extension/releases/download/v1.3.0/dataxapi-chromium-1.3.0.zip) · [拿一个账户：免费试用最多 333 次，不用绑卡](https://dataxapi.com/zh/signin/?button=gh-comment-exporter-extension) · [介绍页](https://dataxapi.com/zh/tools/browser-extension/?ref=gh-comment-exporter-extension) · [English](#english)

![侧边栏列出一条抖音视频能做的事：导出评论、视频转文字、存成 Markdown，每件都写着大约和最多多少钱](screenshots/zh-1.png)

图里的视频是示例，价格是真的。

## 三步装好

1. 在 [Chrome 应用商店](https://chromewebstore.google.com/detail/tiktok-youtube-comment-ex/hidghoionnllpfbhhhjekfkoelbkfmjm) 点“添加至 Chrome”。Edge 也能从这里装。
2. 点工具栏上的拼图图标，把 DataXAPI 固定住。
3. 打开一条视频，点 DataXAPI 图标，在侧边栏里登录，点“开始”。

打不开 GitHub 的话，从官网下载同一个包：[https://dataxapi.com/extension/dataxapi-chromium-1.3.0.zip](https://dataxapi.com/extension/dataxapi-chromium-1.3.0.zip)。

不想注册，点“免费导出”就行。要导更多再登录：点“登录 DataXAPI”，在打开的网页里用邮箱或谷歌登录，点“同意”，侧边栏会自动登录。

- Firefox：在 [Firefox 附加组件](https://addons.mozilla.org/firefox/addon/dataxapi/) 安装，要 140 以上的版本。

## 导出来是这样

2026-12-24 用这个插件导出一条抖音视频的评论：要 50 条，按整页取到 60 条，扣 $0.006。这是表头和其中 3 条，昵称去掉了；文件里另有每条评论的编号。

```csv
昵称,内容,时间,点赞,回复数,属地
（略）,设计师：终于有人能懂我设计的意义[比心],2026-10-10 15:45,11391,1,河南
（略）,这束光！赋予了灵魂[赞],2026-10-10 15:44,928,1,山西
（略）,好聪明呀，瞬间赋予了灵魂，让人热泪盈眶[流泪],2026-10-10 15:43,2738,1,北京
```

可以连回复一起导出，回复排在它回的那条下面。Excel、CSV、Markdown 都能下载，点“复制表格”就能贴进飞书表格、Google 表格和 Excel，也能连同一句提问复制给 AI。

![评论导出成表格，带昵称、内容、点赞、属地和时间，回复排在评论下面](screenshots/zh-2.png)

图里的昵称和评论是示例。

## 找低粉爆款，看博主哪条火了

- 在抖音、TikTok、X 或知乎上搜一个词，导出的表里有作者粉丝数、赞（或播放）是粉丝的几倍。勾上“只留低粉爆款”，只留粉丝少、数据却高的，按倍数从高到低排。粉丝上限、赞或播放的下限、倍数都能改。
- 打开博主主页导出作品，表里有一列“是这个账号平时的几倍”：这条的赞或播放，除以表里其余作品的中位数。

都用这次导出已经取到的数算，不另外收费。

![抖音搜“露营”的结果，勾了“只留低粉爆款”，写着作者粉丝数和赞是粉丝的几倍](screenshots/zh-4.png)

图里是 2026-12-26 搜“露营”的真实结果，没有列出作者。

## 各平台能导出什么，多少钱

按[现行目录价](https://dataxapi.com/zh/pricing/?ref=gh-comment-exporter-extension)算的大约数。每次的准数，点“开始”前写在按钮旁边。

| 平台 | 100 条评论或评价 | 账号的 100 条作品 | 100 条搜索结果 | 一条视频转文字 | 一篇存成 Markdown |
| --- | --- | --- | --- | --- | --- |
| 抖音 | 评论 $0.01，评价 $0.125 | $0.01 | $0.26 | $0.002，每分钟加 $0.0038 | $0.002 |
| 小红书 | 评论 $0.2，评价 $0.18 | $0.1 | $0.1 | $0.02，每分钟加 $0.0038 | $0.02 |
| B 站 | $0.01 | $0.008 至 $0.018 | $0.01 | $0.004，每分钟加 $0.0038 | $0.002 |
| 公众号 | $0.1 | $0.22 | — | — | $0.02 |
| 视频号 | $0.12 | $0.16 | — | $0.02，每分钟加 $0.0038 | $0.02 |
| 快手 | $0.006 | $0.102 | $0.2 | $0.002，每分钟加 $0.0038 | $0.002 |
| 微博 | $0.01 | $0.01 | $0.02 | $0.002，每分钟加 $0.0038 | $0.002 |
| 知乎 | — | — | $0.012 | — | — |
| 今日头条 | $0.01 | $0.15 | — | — | $0.03 |
| YouTube | $0.01 | $0.008 至 $0.02 | $0.005 | $0.002 | $0.001 至 $0.002 |
| TikTok | 评论 $0.004，评价 $0.02 | $0.02 | $0.008 | $0.002 | $0.002 |
| Instagram | $0.014 | $0.018 | $0.0125 | $0.002 | $0.002 |
| X（推特） | $0.006 | $0.01 | $0.01 | $0.002 | $0.0003 至 $0.002 |
| Threads | — | — | $0.002 | — | $0.002 |
| Facebook | $0.022 | $0.05 至 $0.068 | — | $0.002 | $0.002 |
| LinkedIn | $0.065 | $0.016 至 $0.02 | $0.02 | $0.002 | $0.002 |
| Reddit | $0.026 | $0.008 | $0.008 至 $0.012 | $0.002 | $0.002 |
| Telegram | — | $0.01 | — | — | $0.002 |
| 豆瓣 | 评论 $0.03，评价 $0.015 | — | — | — | — |
| 亚马逊（美国站） | $0.03 | — | — | — | — |
| 速卖通 | $0.015 | — | — | — | — |
| 京东 | $0.2 | — | — | — | — |
| 1688 | $0.075 | — | — | — | — |
| App Store | $0.012 | — | — | — | — |
| Google Play | $0.009 | — | — | — | — |
| Trustpilot | $0.01 | — | — | — | — |
| Airbnb | $0.015 | — | — | — | — |
| Tripadvisor | $0.0045 | — | — | — | — |

“—”是这个平台没有这一项。公众号、视频号、快手打开一条作品，就能导出它所属账号的作品。搜索结果能取多少条看平台，点“开始”前会写明。其他公开网页也能存成 Markdown。

## 怎么收费，怎么停

- 按页从 DataXAPI 余额里扣，不是包月。最低充 $10，余额不过期。
- 点“开始”前写着两个数：大约多少、最多多少。扣到“最多”就停，不会超过。
- 随时可以点“停止”。取到的都留着，能下载。断网、关掉侧边栏也一样，在“最近”里打开，点“接着取”，扣过的部分不会再扣一次。
- 没取全的，界面和文件里都会写明差多少。

## 它读什么，存什么

- 只在你点图标或“读取当前页”时，读当前页面的网址。不读页面内容，不记录你看过哪些网页。
- 点“开始”或“免费导出”后，把链接、其中的编号或搜索词发给 DataXAPI，取回公开内容。用不到你在抖音、小红书上的账号。
- DataXAPI 的 Key 和最近 10 次导出存在你的电脑上，导出 7 天后自动删除，也可以随时清空。
- 要的权限只有：当前标签页的网址（点图标时）、本机存储、侧边栏，以及访问 `api.dataxapi.com`。

[隐私政策](https://dataxapi.com/zh/privacy/?ref=gh-comment-exporter-extension)。只导出你有权使用的公开内容，并遵守当地法律和平台规则。这是独立产品，和上面提到的平台没有关系。

## 每天跑、几百条链接一起跑

插件适合边看边导。要定时跑、批量跑，用这些：

- [抖音多条视频的评论批量导出](https://github.com/data-x-api/douyin-comments-export)、[B 站视频评论导出](https://github.com/data-x-api/bilibili-comments-export)：一个脚本一件事
- [每天盯同行账号和关键词](https://github.com/data-x-api/social-media-monitor)
- [全部接口和 MCP](https://dataxapi.com/zh/apis/?ref=gh-comment-exporter-extension)：接进自己的程序或 AI

## 从源码构建

要 Node 24 和 npm 11：

```bash
git clone https://github.com/data-x-api/comment-exporter-extension && cd comment-exporter-extension
npm ci && npm run build
```

Chrome、Edge 用的在 `apps/extension/dist/chromium`，Firefox 用的在 `apps/extension/dist/firefox`，和 v1.3.0 发布的包逐个文件相同。

代码都在 `apps/extension/src`：`platforms.ts` 是平台表，加一个平台就加一行；`run.ts` 是取数和计费；`panel.ts` 是侧边栏。插件里没有第三方库。

## English

**Export TikTok, YouTube, Instagram, X and Reddit comments, posts and search results to Excel or CSV from a side panel, and turn videos into text.** Open a post, click the icon. On a profile it exports the account's posts, on a search page the results for your keyword. It also saves pages as Markdown, on 28 platforms including Douyin, Xiaohongshu (RedNote), Bilibili and WeChat. You don't sign in to those platforms and need no cookies. Data comes from [DataXAPI](https://dataxapi.com/?ref=gh-comment-exporter-extension), paid per use: 100 YouTube comments cost about $0.01, and failed calls are not charged.

**Try it without an account**: click Export free and the site opens with your link filled in. The first 100 comments of a post are free, with a daily limit.

[Download](https://github.com/data-x-api/comment-exporter-extension/releases/download/v1.3.0/dataxapi-chromium-1.3.0.zip) · [Free trial, up to 333 calls, no card](https://dataxapi.com/signin/?button=gh-comment-exporter-extension) · [About the extension](https://dataxapi.com/tools/browser-extension/?ref=gh-comment-exporter-extension)

![The side panel lists what can be done with a video, each with about how much and the most it costs](screenshots/en-1.png)

The video shown is a sample; the prices are real.

### Install it in three steps

1. Add it from the [Chrome Web Store](https://chromewebstore.google.com/detail/tiktok-youtube-comment-ex/hidghoionnllpfbhhhjekfkoelbkfmjm). Edge installs it from there too.
2. Click the puzzle icon in the toolbar and pin DataXAPI.
3. Open a video, click the DataXAPI icon, sign in in the side panel and click Start.

No account needed for the free part. For more, click “Sign in to DataXAPI”, sign in by email or Google on the page that opens, and click Approve. The panel signs in by itself.

- Firefox: install it from [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/dataxapi/), version 140 or later.

### What you get

Comments of the first video on YouTube, exported with this extension on 2026-12-24: 50 asked for, 60 brought in whole pages, $0.006 charged. The header and three rows, names removed; the file also has each comment's ID.

```csv
Name,Text,Likes,Replies
(removed),"Seeing ""20 years ago"" on a YouTube video makes me feel a certain type of way",216000,994
(removed),Did... did YouTube just recommend me this video 21 years later?,32000,993
(removed),I love how people are still coming here regularly,50000,418
```

Replies can come too, each under the comment it answers. Download Excel, CSV or Markdown, copy the table straight into Google Sheets, Excel or Lark, or copy the result with a question for your AI.

Our [YouTube export walkthrough](https://dev.to/dataxapi/how-to-export-tiktok-and-youtube-comments-to-excel-or-csv-1j31) shows how we got 60 rows and how to count the ones with at least one Unicode letter in the CSV’s `Text` column.

### Small accounts that went viral, and an account's hits

- Search on TikTok or X and the table has each author's followers, and how many times that number the views reached. Tick “Only viral posts by small accounts” to keep only those, highest first. The three limits can be changed.
- Export an account's posts and a column says how many times its usual views or likes each one got: its own figure divided by the median of the other posts in the table.

Both use what the export already brought, at no extra charge.

![TikTok results for camping tips with only viral posts by small accounts kept](screenshots/en-4.png)

Real results for “camping tips” on 2026-12-26, without the authors.

### What each platform gives, and what it costs

At the [current prices](https://dataxapi.com/pricing/?ref=gh-comment-exporter-extension), for about 100 items. The exact figures for a run stand beside its Start button.

| Platform | 100 comments or reviews | 100 posts of an account | 100 search results | One video to text | One page to Markdown |
| --- | --- | --- | --- | --- | --- |
| Douyin | comments $0.01, reviews $0.125 | $0.01 | $0.26 | $0.002 + $0.0038 a minute | $0.002 |
| RedNote (Xiaohongshu) | comments $0.2, reviews $0.18 | $0.1 | $0.1 | $0.02 + $0.0038 a minute | $0.02 |
| Bilibili | $0.01 | $0.008 to $0.018 | $0.01 | $0.004 + $0.0038 a minute | $0.002 |
| WeChat Official Accounts | $0.1 | $0.22 | — | — | $0.02 |
| WeChat Channels | $0.12 | $0.16 | — | $0.02 + $0.0038 a minute | $0.02 |
| Kuaishou | $0.006 | $0.102 | $0.2 | $0.002 + $0.0038 a minute | $0.002 |
| Weibo | $0.01 | $0.01 | $0.02 | $0.002 + $0.0038 a minute | $0.002 |
| Zhihu | — | — | $0.012 | — | — |
| Toutiao | $0.01 | $0.15 | — | — | $0.03 |
| YouTube | $0.01 | $0.008 to $0.02 | $0.005 | $0.002 | $0.001 to $0.002 |
| TikTok | comments $0.004, reviews $0.02 | $0.02 | $0.008 | $0.002 | $0.002 |
| Instagram | $0.014 | $0.018 | $0.0125 | $0.002 | $0.002 |
| X (Twitter) | $0.006 | $0.01 | $0.01 | $0.002 | $0.0003 to $0.002 |
| Threads | — | — | $0.002 | — | $0.002 |
| Facebook | $0.022 | $0.05 to $0.068 | — | $0.002 | $0.002 |
| LinkedIn | $0.065 | $0.016 to $0.02 | $0.02 | $0.002 | $0.002 |
| Reddit | $0.026 | $0.008 | $0.008 to $0.012 | $0.002 | $0.002 |
| Telegram | — | $0.01 | — | — | $0.002 |
| Douban | comments $0.03, reviews $0.015 | — | — | — | — |
| Amazon (US) | $0.03 | — | — | — | — |
| AliExpress | $0.015 | — | — | — | — |
| JD.com | $0.2 | — | — | — | — |
| 1688 | $0.075 | — | — | — | — |
| App Store | $0.012 | — | — | — | — |
| Google Play | $0.009 | — | — | — | — |
| Trustpilot | $0.01 | — | — | — | — |
| Airbnb | $0.015 | — | — | — | — |
| Tripadvisor | $0.0045 | — | — | — | — |

“—” means the platform has no such export. On WeChat, WeChat Channels and Kuaishou, open any one post to export its account's posts. How many results a search gives depends on the platform; the panel says so before you start. Any other public page can be saved as Markdown.

### Charges, stopping, privacy

- Each page is charged to your DataXAPI balance; no subscription. The smallest top-up is $10 and the balance doesn't expire.
- Start shows about how much, and the most. A run stops at the most and never goes over it.
- Stop at any time. What you have is kept. After a lost connection or a closed panel, open the export under Recent and click Continue; what was charged is not charged again.
- It reads the address of the current page only when you click its icon or “Use this page”, never the page itself. When you click Start or Export free, it sends the link, the ID in it or the words you searched for to DataXAPI.
- Your key and last 10 exports stay on your computer; exports are deleted after 7 days. [Privacy policy](https://dataxapi.com/privacy/?ref=gh-comment-exporter-extension).

Export only public content you have the right to use. This is an independent product, not affiliated with the platforms named here.

### Build it

Node 24 and npm 11: `npm ci && npm run build`. The packages are in `apps/extension/dist`, identical file by file to those of v1.3.0.

## License

MIT
