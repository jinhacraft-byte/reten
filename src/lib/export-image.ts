import { toBlob } from "html-to-image";

const toDataUrl = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
};

const normalize = (s: string) => s.replace(/["'\s]/g, "").toLowerCase();

/**
 * 화면에서 실제로 쓰인 글꼴 파일만 골라 이미지에 넣습니다.
 * 한글 웹폰트는 유니코드 구간별로 100개 가까이 쪼개져 있어서 전부 받으면 저장이 오래 걸립니다.
 */
async function usedFontCss(): Promise<string> {
  const loaded = new Set(
    [...document.fonts]
      .filter((f) => f.status === "loaded")
      .map((f) => `${normalize(f.family)}|${normalize(f.unicodeRange)}`),
  );
  const rules = [...document.styleSheets].flatMap((sheet) => {
    try {
      return [...sheet.cssRules]
        .filter((r): r is CSSFontFaceRule => r instanceof CSSFontFaceRule)
        .map((rule) => ({ rule, base: sheet.href ?? location.href }));
    } catch {
      return []; // 다른 출처의 스타일시트는 읽을 수 없습니다.
    }
  });
  const embedded = await Promise.all(
    rules.map(async ({ rule, base }) => {
      const family = rule.style.getPropertyValue("font-family");
      const range = rule.style.getPropertyValue("unicode-range") || "U+0-10FFFF";
      const src = rule.style.getPropertyValue("src").match(/url\(["']?([^"')]+)["']?\)/)?.[1];
      if (!src || !loaded.has(`${normalize(family)}|${normalize(range)}`)) return "";
      try {
        const data = await toDataUrl(new URL(src, base).href);
        return `@font-face{font-family:${family};font-weight:${rule.style.getPropertyValue("font-weight") || "400"};unicode-range:${range};src:url(${data})}`;
      } catch {
        return ""; // 받지 못한 글꼴은 대체 글꼴로 저장됩니다.
      }
    }),
  );
  return embedded.join("\n");
}

export async function downloadPng(node: HTMLElement, filename: string) {
  await document.fonts.ready;
  const blob = await toBlob(node, { pixelRatio: 2, fontEmbedCSS: await usedFontCss() });
  if (!blob) throw new Error("이미지를 만들지 못했습니다.");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
