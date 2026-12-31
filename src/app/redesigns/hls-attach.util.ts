export interface HlsAttachCallbacks {
  onManifestParsed?: () => void;
  onError?: (message: string) => void;
}

const DEFAULT_ERROR_MSG = "לא הצלחנו לטעון את הסרטון כרגע. נסו שוב.";

/**
 * Dynamically loads hls.js on browsers supporting MSE and falls back to native
 * HLS playback on Safari / iOS. Keeps hls.js out of SSR prerendering and the
 * initial bundle.
 */
export async function attachHlsStream(
  video: HTMLVideoElement,
  src: string,
  callbacks: HlsAttachCallbacks = {}
): Promise<() => void> {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  let destroyed = false;
  let cleanupFn: () => void = () => undefined;

  try {
    const hlsModule = await import("hls.js");
    const Hls = hlsModule.default;

    if (destroyed) {
      return () => undefined;
    }

    if (Hls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        backBufferLength: 30,
      });

      let networkRetries = 0;
      let mediaRetries = 0;

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (!destroyed) {
          callbacks.onManifestParsed?.();
        }
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (destroyed || !data.fatal) {
          return;
        }
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR && networkRetries < 3) {
          networkRetries += 1;
          hls.startLoad();
          return;
        }
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRetries < 2) {
          mediaRetries += 1;
          hls.recoverMediaError();
          return;
        }
        hls.destroy();
        callbacks.onError?.(DEFAULT_ERROR_MSG);
      });

      hls.attachMedia(video);
      hls.loadSource(src);

      cleanupFn = () => {
        destroyed = true;
        hls.destroy();
      };
      return cleanupFn;
    }
  } catch {
    // Fall through to native HLS check below if dynamic import fails
  }

  if (destroyed) {
    return () => undefined;
  }

  if (video.canPlayType("application/vnd.apple.mpegurl")) {
    const onLoaded = () => {
      if (!destroyed) {
        callbacks.onManifestParsed?.();
      }
    };
    const onNativeError = () => {
      if (!destroyed) {
        callbacks.onError?.(DEFAULT_ERROR_MSG);
      }
    };

    video.addEventListener("loadedmetadata", onLoaded, { once: true });
    video.addEventListener("error", onNativeError);
    video.src = src;
    video.load();

    cleanupFn = () => {
      destroyed = true;
      video.removeEventListener("loadedmetadata", onLoaded);
      video.removeEventListener("error", onNativeError);
      video.removeAttribute("src");
      video.load();
    };
    return cleanupFn;
  }

  callbacks.onError?.("הדפדפן אינו תומך בהפעלת הווידאו.");
  return () => undefined;
}
