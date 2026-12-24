// The manifest: what the extension is and the little it asks for. One for Chrome and Edge, one for Firefox, which has
// a sidebar where the others have a side panel.
export const NAMES = {
  en: { name: "TikTok & YouTube Comment Exporter, Posts to Excel, Video to Text – DataXAPI", description: "Export TikTok, YouTube, Instagram, X and Reddit comments, posts and search results to Excel or Google Sheets. Video transcripts." },
  zh_CN: { name: "小红书、抖音、B站评论和笔记导出 Excel，视频转文字 – DataXAPI", description: "把小红书、抖音、B站的评论、博主笔记、账号作品和搜索结果导出成 Excel、CSV，或复制到飞书表格。视频提取文案转文字，文章存成 Markdown。不用登录目标平台。" },
} as const;

export function manifest(target: "chromium" | "firefox", version: string): object {
  const icons = Object.fromEntries([16, 32, 48, 128].map((size) => [size, `icons/${size}.png`]));
  return {
    manifest_version: 3,
    name: "__MSG_name__",
    description: "__MSG_description__",
    default_locale: "en",
    version,
    homepage_url: "https://dataxapi.com/?ref=browser-extension",
    icons,
    action: { default_icon: icons, default_title: "DataXAPI" },
    // activeTab: the address of a tab, only once its toolbar icon is clicked. storage: the key and the last exports.
    permissions: ["activeTab", "storage", ...(target === "chromium" ? ["sidePanel"] : [])],
    // The one address it may ask.
    host_permissions: ["https://api.dataxapi.com/*"],
    content_security_policy: { extension_pages: "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src https://api.dataxapi.com" },
    // Mozilla's rule: what is stored must not come from a private window.
    ...(target === "chromium"
      ? { minimum_chrome_version: "116", background: { service_worker: "background.js", type: "module" }, side_panel: { default_path: "panel.html" } }
      : {
          incognito: "not_allowed",
          background: { scripts: ["background.js"], type: "module" },
          sidebar_action: { default_panel: "panel.html", default_title: "DataXAPI", default_icon: icons, open_at_install: false },
          browser_specific_settings: { gecko: { id: "extension@dataxapi.com", strict_min_version: "140.0", data_collection_permissions: { required: ["authenticationInfo", "browsingActivity"] } } },
        }),
  };
}
