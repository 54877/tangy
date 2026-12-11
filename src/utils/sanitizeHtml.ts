import DOMPurify from "dompurify";

//限制 base64 圖片長度，避免過大的圖片資料塞入課程內容
const MAX_IMAGE_DATA_URL_LENGTH = 7_000_000;

//只允許課程編輯器需要的標籤，避免執行腳本或嵌入外部內容
const ALLOWED_TAGS = [
  "p",
  "br",
  "div",
  "h2",
  "h3",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "ul",
  "ol",
  "li",
  "font",
  "img",
];

//只允許必要的 HTML 屬性，避免事件處理器等危險屬性注入
const ALLOWED_ATTR = ["color", "src", "alt", "width"];

//驗證文字顏色，只接受六位數十六進位色碼
const isSafeColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value);

//驗證圖片網址，只允許 HTTP 或 HTTPS，阻擋 javascript: 等危險協定
export const isSafeImageUrl = (value: string) => {
  try {
    const url = new URL(value, "https://tangy.local");
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};

//驗證 base64 圖片，只允許 JPG、JPEG、WebP，並限制資料長度
const isSafeImageDataUrl = (value: string) =>
  /^data:image\/(jpg|jpeg|webp);base64,[a-z0-9+/=\s]+$/i.test(value) &&
  value.length <= MAX_IMAGE_DATA_URL_LENGTH;

//確認圖片來源是安全網址或符合格式限制的 base64 圖片
export const isSafeImageSource = (value: string) =>
  isSafeImageUrl(value) || isSafeImageDataUrl(value);

//逐一檢查 HTML 屬性，移除不適用於該標籤或不符合格式的屬性值
DOMPurify.addHook("uponSanitizeAttribute", (node, data) => {
  const tagName = node.nodeName.toLowerCase();
  const attributeName = data.attrName.toLowerCase();
  const allowedForTag =
    (tagName === "font" && attributeName === "color") ||
    (tagName === "img" && ["src", "alt", "width"].includes(attributeName));

  if (!allowedForTag) {
    data.keepAttr = false;
    return;
  }

  if (tagName === "font" && !isSafeColor(data.attrValue)) {
    data.keepAttr = false;
  }
  if (tagName === "img" && attributeName === "src" && !isSafeImageSource(data.attrValue)) {
    data.keepAttr = false;
  }
  if (
    tagName === "img" &&
    attributeName === "width" &&
    (!/^\d{1,4}$/.test(data.attrValue) || Number(data.attrValue) > 2000)
  ) {
    data.keepAttr = false;
  }
});

//清理課程 HTML：移除危險標籤與屬性，並套用後端相同的允許規則
export function sanitizeCourseContent(html: string): string {
  const cleanHtml = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    FORBID_TAGS: [
      "script",
      "style",
      "iframe",
      "object",
      "embed",
      "svg",
      "math",
      "template",
    ],
    // Backend allows relative HTTP(S) image URLs and selected base64 image types.
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    ADD_DATA_URI_TAGS: ["img"],
  });

  //再次確認圖片來源，移除沒有安全來源的圖片元素
  const documentNode = new DOMParser().parseFromString(cleanHtml, "text/html");
  documentNode.body.querySelectorAll("img").forEach((image) => {
    const src = image.getAttribute("src") ?? "";
    if (!isSafeImageSource(src)) {
      image.remove();
    }
  });

  return documentNode.body.innerHTML;
}
