// What this extension is called and says of itself in a browser and in the stores. Its page on the site and its public
// repository say the same.
export const NAMES = {
  en: { name: "TikTok & YouTube Comment Exporter, Posts to Excel, Video to Text – DataXAPI", description: "Export TikTok, YouTube, Instagram, X and Reddit comments, posts and search results to Excel or Google Sheets. Video transcripts." },
  zh_CN: { name: "小红书、抖音、B站评论和笔记导出 Excel，找爆款，视频转文字 – DataXAPI", description: "把小红书、抖音、B站的评论、博主笔记、账号作品和搜索结果导出成 Excel、CSV，或复制到飞书表格。抖音搜索结果能只留低粉爆款。视频提取文案转文字，文章存成 Markdown。不用登录目标平台。" },
} as const;
export const ABOUT = { gecko: "extension@dataxapi.com", title: "DataXAPI", source: "browser-extension" } as const;
