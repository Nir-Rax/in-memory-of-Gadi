export const TV_OVERRIDE_KEY = "gadi_tv_mode_override_v1";

const TV_UA_REGEX =
  /\b(android[\s_-]*tv|google[\s_-]*tv|smart[\s_-]*tv|aft[a-z0-9]+|fire[\s_-]*tv|bravia|mibox\d*|mi[\s_-]*box\d*|mitv\d*|shield|chromecast|crkey|tv[\s_-]*bro|browsehere|puffin[\s_-]*tv|jiopages|odin|leanback|large[\s_-]*screen|tizen|web0s|webos|netcast|viera|aquos|hbbtv|opera[\s_-]*tv)\b/i;

export interface TvModeDetection {
  active: boolean;
  source: "url" | "device" | "none";
}

export function isAndroidOrSmartTvDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }

  const ua = navigator.userAgent || "";
  if (TV_UA_REGEX.test(ua)) {
    return true;
  }

  const isAndroidNonMobile = /android/i.test(ua) && !/mobile/i.test(ua);
  const noTouch = (navigator.maxTouchPoints ?? 0) === 0;
  const wideLandscapeScreen =
    window.screen.width >= 960 && window.screen.width > window.screen.height;

  return isAndroidNonMobile && noTouch && wideLandscapeScreen;
}

export function detectTvMode(): TvModeDetection {
  if (typeof window === "undefined") {
    return { active: false, source: "none" };
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const tvParam = (params.get("tv") || "").toLowerCase();

    if (tvParam === "0" || tvParam === "false") {
      window.sessionStorage.setItem(TV_OVERRIDE_KEY, "0");
      return { active: false, source: "none" };
    }

    const isTvPath = /^\/tv\/?$/i.test(window.location.pathname);
    if (tvParam === "1" || tvParam === "true" || isTvPath) {
      window.sessionStorage.removeItem(TV_OVERRIDE_KEY);
      return { active: true, source: "url" };
    }

    if (window.sessionStorage.getItem(TV_OVERRIDE_KEY) === "0") {
      return { active: false, source: "none" };
    }
  } catch {
    // Fall back to UA check if sessionStorage or URL parsing is restricted
  }

  if (isAndroidOrSmartTvDevice()) {
    return { active: true, source: "device" };
  }

  return { active: false, source: "none" };
}

export function exitTvModeToSite(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(TV_OVERRIDE_KEY, "0");
  } catch {
    // Ignore storage restrictions
  }

  document.documentElement.classList.remove("gadi-tv-boot");

  try {
    const url = new URL(window.location.href);
    const isTvPath = /^\/tv\/?$/i.test(url.pathname);
    const hasTvParam = url.searchParams.has("tv");
    if (isTvPath || hasTvParam) {
      url.pathname = "/";
      url.searchParams.delete("tv");
      const next = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState({}, "", next || "/");
    }
  } catch {
    // Ignore history restrictions
  }
}
