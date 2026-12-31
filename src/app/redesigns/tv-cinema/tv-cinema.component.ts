import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Inject,
  OnDestroy,
  Output,
  PLATFORM_ID,
  QueryList,
  ViewChild,
  ViewChildren,
  afterNextRender,
} from "@angular/core";
import { CommonModule, isPlatformBrowser } from "@angular/common";
import { MEMORIAL_CONTENT } from "../memorial-content.data";
import { attachHlsStream } from "../hls-attach.util";

interface WebkitFullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface WebkitFullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

@Component({
  selector: "app-tv-cinema",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      #tvRoot
      class="tv-root"
      dir="rtl"
      [class.tv-hud-visible]="hudVisible && !needsUserStart"
      (mousemove)="wakeHud()"
      (click)="onStageClick()"
    >
      <video
        #tvVideo
        class="tv-video"
        playsinline
        preload="auto"
        [loop]="isLoopEnabled"
        [attr.poster]="content.videoPosterUrl"
        (play)="onPlay()"
        (pause)="onPause()"
        (waiting)="isBuffering = true"
        (playing)="onPlaying()"
        (canplay)="isBuffering = false"
        (timeupdate)="onTimeUpdate()"
        (durationchange)="onDurationChange()"
        (ended)="onEnded()"
      ></video>

      <!-- Option B Fallback Overlay (shown when unmuted autoplay is blocked) -->
      <div
        class="tv-start-overlay"
        *ngIf="needsUserStart && !errorMessage"
        [style.background-image]="'url(' + content.videoPosterUrl + ')'"
        (click)="$event.stopPropagation()"
      >
        <div class="tv-start-vignette"></div>
        <div class="tv-start-card">
          <div class="tv-candle-dot" aria-hidden="true"></div>
          <h1 class="tv-heading">לזכרו של סמ"ש גד (גדי) רחמים ז"ל</h1>
          <p class="tv-meta">
            <span dir="ltr">{{ content.years }}</span>
            • סרט הנצחה •
            <span dir="ltr">{{ content.videoDurationLabel }}</span>
          </p>

          <button
            #tvStartBtn
            type="button"
            class="tv-start-btn"
            (click)="startFromUserGesture()"
          >
            <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor" aria-hidden="true">
              <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11-6.86a1 1 0 0 0 0-1.7l-11-6.86A1 1 0 0 0 8 5.14Z" />
            </svg>
            <span>הפעל סרטון</span>
          </button>

          <p class="tv-remote-hint">לחצו OK בשלט להפעלה במסך מלא עם שמע</p>

          <button
            #tvExitStartBtn
            type="button"
            class="tv-exit-link"
            (click)="onExitToSite()"
          >
            מעבר לאתר ההנצחה המלא
          </button>
        </div>
      </div>

      <!-- Loading spinner during initial attach or buffering -->
      <div class="tv-spinner-wrap" *ngIf="(isBuffering || !manifestReady) && !needsUserStart && !errorMessage">
        <div class="tv-spinner"></div>
      </div>

      <!-- Error screen -->
      <div class="tv-error-screen" *ngIf="errorMessage" role="alert" (click)="$event.stopPropagation()">
        <p class="tv-error-text">{{ errorMessage }}</p>
        <div class="tv-error-actions">
          <button type="button" class="tv-start-btn" (click)="retryLoad()">נסה שוב</button>
          <button type="button" class="tv-exit-link" (click)="onExitToSite()">מעבר לאתר ההנצחה המלא</button>
        </div>
      </div>

      <!-- Seek pill -->
      <div class="tv-seek-pill" *ngIf="seekFeedback && !needsUserStart" aria-live="polite">
        {{ seekFeedback }}
      </div>

      <!-- Top OSD Title -->
      <div class="tv-top-osd" *ngIf="!needsUserStart && !errorMessage">
        <div class="tv-osd-title">{{ content.videoTitle }}</div>
        <div class="tv-osd-status">
          <span *ngIf="isLoopEnabled">ניגון חוזר פעיל</span>
          <span *ngIf="!isLoopEnabled">ניגון יחיד</span>
        </div>
      </div>

      <!-- Bottom Remote-Friendly HUD -->
      <div
        class="tv-bottom-hud"
        *ngIf="!needsUserStart && !errorMessage"
        (click)="$event.stopPropagation()"
      >
        <div class="tv-progress-row" dir="ltr">
          <span class="tv-time">{{ formatTime(currentTime) }}</span>
          <div class="tv-progress-track">
            <div class="tv-progress-fill" [style.width.%]="progressPercent"></div>
          </div>
          <span class="tv-time">{{ duration > 0 ? formatTime(duration) : content.videoDurationLabel }}</span>
        </div>

        <div class="tv-hud-actions">
          <button #hudBtn type="button" class="tv-hud-btn primary" (click)="togglePlay()">
            {{ isPlaying ? "השהה" : "הפעל" }}
          </button>
          <button #hudBtn type="button" class="tv-hud-btn" (click)="restartVideo()">
            התחל מההתחלה
          </button>
          <button #hudBtn type="button" class="tv-hud-btn" (click)="toggleLoop()">
            ניגון חוזר: {{ isLoopEnabled ? "פעיל" : "כבוי" }}
          </button>
          <button #hudBtn type="button" class="tv-hud-btn" (click)="toggleFullscreen()">
            {{ isFullscreen ? "יציאה ממסך מלא" : "מסך מלא" }}
          </button>
          <button #hudBtn type="button" class="tv-hud-btn subtle" (click)="onExitToSite()">
            מעבר לאתר המלא
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .tv-root {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        background: #000;
        z-index: 9999;
        overflow: hidden;
        color: #f3eadc;
        font-family: "Heebo", "Segoe UI", "Arial Hebrew", Arial, sans-serif;
      }

      .tv-video {
        width: 100%;
        height: 100%;
        display: block;
        object-fit: contain;
        background: #000;
      }

      /* Option B Start Overlay */
      .tv-start-overlay {
        position: absolute;
        inset: 0;
        background-size: cover;
        background-position: center 25%;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10;
      }

      .tv-start-vignette {
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at center, rgba(14, 11, 9, 0.56) 0%, rgba(7, 5, 4, 0.88) 70%, #000 100%),
          linear-gradient(to bottom, rgba(0, 0, 0, 0.65), rgba(0, 0, 0, 0.78));
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
      }

      .tv-start-card {
        position: relative;
        z-index: 2;
        max-width: 780px;
        width: 90%;
        text-align: center;
        padding: 44px 36px;
        border-radius: 28px;
        background: rgba(18, 13, 10, 0.78);
        border: 1px solid rgba(226, 167, 83, 0.34);
        box-shadow: 0 32px 90px rgba(0, 0, 0, 0.78);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 18px;
      }

      .tv-candle-dot {
        width: 14px;
        height: 22px;
        border-radius: 50% 50% 45% 45% / 70% 70% 30% 30%;
        background: radial-gradient(circle at 50% 65%, #fff3d2 0%, #f0be74 45%, #d68c2e 100%);
        box-shadow: 0 0 24px rgba(240, 190, 116, 0.9);
      }

      .tv-heading {
        margin: 0;
        font-family: "Frank Ruhl Libre", "Segoe UI", serif;
        font-size: clamp(1.9rem, 3.6vw, 3.1rem);
        font-weight: 700;
        color: #f3e0bc;
        line-height: 1.25;
      }

      .tv-meta {
        margin: 0;
        font-size: clamp(1.05rem, 1.8vw, 1.35rem);
        color: #d7c7b2;
      }

      .tv-start-btn {
        margin-top: 8px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 14px;
        padding: 20px 54px;
        border-radius: 999px;
        border: 3px solid transparent;
        background: linear-gradient(135deg, #f3c882 0%, #e2a753 60%, #c6832d 100%);
        color: #0e0b09;
        font-size: clamp(1.35rem, 2.2vw, 1.75rem);
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 14px 40px rgba(0, 0, 0, 0.65), 0 0 38px rgba(226, 167, 83, 0.5);
        transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
      }

      .tv-start-btn:hover,
      .tv-start-btn:focus,
      .tv-start-btn:focus-visible {
        transform: scale(1.06);
        border-color: #fff6e5;
        box-shadow: 0 0 0 6px rgba(240, 190, 116, 0.45), 0 18px 46px rgba(0, 0, 0, 0.72);
        outline: none;
      }

      .tv-remote-hint {
        margin: 6px 0 0;
        font-size: clamp(0.95rem, 1.4vw, 1.15rem);
        color: #e8cea2;
      }

      .tv-exit-link {
        margin-top: 10px;
        background: rgba(255, 245, 230, 0.08);
        border: 2px solid rgba(224, 214, 200, 0.26);
        color: #dfd3c2;
        padding: 10px 24px;
        border-radius: 999px;
        font-size: 1rem;
        cursor: pointer;
        transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
      }

      .tv-exit-link:hover,
      .tv-exit-link:focus,
      .tv-exit-link:focus-visible {
        background: rgba(226, 167, 83, 0.22);
        border-color: #f0be74;
        color: #fff5e3;
        outline: none;
      }

      /* Spinner & Error */
      .tv-spinner-wrap {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        pointer-events: none;
        z-index: 6;
      }

      .tv-spinner {
        width: 68px;
        height: 68px;
        border-radius: 50%;
        border: 5px solid rgba(226, 167, 83, 0.22);
        border-top-color: #f0be74;
        animation: tvSpin 0.85s linear infinite;
      }

      @keyframes tvSpin {
        to {
          transform: rotate(360deg);
        }
      }

      .tv-error-screen {
        position: absolute;
        inset: 0;
        background: #0a0806;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 24px;
        padding: 32px;
        text-align: center;
        z-index: 12;
      }

      .tv-error-text {
        margin: 0;
        font-size: 1.4rem;
        color: #f0dfcc;
      }

      .tv-error-actions {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
      }

      /* Seek feedback pill */
      .tv-seek-pill {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        z-index: 8;
        background: rgba(14, 11, 9, 0.86);
        border: 2px solid rgba(226, 167, 83, 0.65);
        color: #f7e4bc;
        padding: 16px 34px;
        border-radius: 999px;
        font-size: 1.65rem;
        font-weight: 800;
        pointer-events: none;
      }

      /* Top OSD & Bottom HUD */
      .tv-top-osd {
        position: absolute;
        top: 0;
        right: 0;
        left: 0;
        padding: 28px 42px 48px;
        background: linear-gradient(to bottom, rgba(0, 0, 0, 0.85) 0%, transparent 100%);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 18px;
        opacity: 0;
        transform: translateY(-10px);
        transition: opacity 0.3s ease, transform 0.3s ease;
        pointer-events: none;
        z-index: 7;
      }

      .tv-bottom-hud {
        position: absolute;
        bottom: 0;
        right: 0;
        left: 0;
        padding: 56px 42px 30px;
        background: linear-gradient(to top, rgba(0, 0, 0, 0.92) 0%, rgba(0, 0, 0, 0.65) 55%, transparent 100%);
        opacity: 0;
        transform: translateY(14px);
        transition: opacity 0.3s ease, transform 0.3s ease;
        pointer-events: none;
        z-index: 7;
      }

      .tv-root.tv-hud-visible .tv-top-osd,
      .tv-root.tv-hud-visible .tv-bottom-hud {
        opacity: 1;
        transform: translateY(0);
        pointer-events: auto;
      }

      .tv-osd-title {
        font-family: "Frank Ruhl Libre", "Segoe UI", serif;
        font-size: clamp(1.3rem, 2.2vw, 1.9rem);
        font-weight: 700;
        color: #f3e0bc;
      }

      .tv-osd-status {
        background: rgba(226, 167, 83, 0.2);
        border: 1px solid rgba(226, 167, 83, 0.45);
        color: #f5cd8a;
        padding: 6px 16px;
        border-radius: 999px;
        font-size: 0.98rem;
        font-weight: 600;
      }

      .tv-progress-row {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-bottom: 18px;
      }

      .tv-time {
        font-size: 1.08rem;
        font-variant-numeric: tabular-nums;
        color: #f0dfcc;
        min-width: 58px;
        text-align: center;
      }

      .tv-progress-track {
        position: relative;
        flex: 1;
        height: 8px;
        border-radius: 999px;
        background: rgba(255, 245, 230, 0.26);
        overflow: hidden;
      }

      .tv-progress-fill {
        position: absolute;
        inset: 0 auto 0 0;
        background: linear-gradient(90deg, #d68f31 0%, #f5cd8a 100%);
        border-radius: 999px;
      }

      .tv-hud-actions {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 14px;
        flex-wrap: wrap;
      }

      .tv-hud-btn {
        background: rgba(30, 22, 16, 0.88);
        border: 2px solid rgba(226, 167, 83, 0.34);
        color: #f3e8d6;
        padding: 12px 24px;
        border-radius: 999px;
        font-size: 1.08rem;
        font-weight: 600;
        cursor: pointer;
        transition: transform 0.16s ease, background-color 0.16s ease, border-color 0.16s ease;
      }

      .tv-hud-btn.primary {
        background: #e2a753;
        border-color: #f0be74;
        color: #0e0b09;
        font-weight: 800;
      }

      .tv-hud-btn.subtle {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(255, 255, 255, 0.24);
      }

      .tv-hud-btn:hover,
      .tv-hud-btn:focus,
      .tv-hud-btn:focus-visible {
        transform: scale(1.06);
        border-color: #fff6e5;
        box-shadow: 0 0 0 4px rgba(240, 190, 116, 0.45);
        outline: none;
      }
    `,
  ],
})
export class TvCinemaComponent implements OnDestroy {
  readonly content = MEMORIAL_CONTENT;

  @Output() exitTvMode = new EventEmitter<void>();

  @ViewChild("tvRoot") tvRootRef?: ElementRef<HTMLDivElement>;
  @ViewChild("tvVideo") tvVideoRef?: ElementRef<HTMLVideoElement>;
  @ViewChild("tvStartBtn") tvStartBtnRef?: ElementRef<HTMLButtonElement>;
  @ViewChild("tvExitStartBtn") tvExitStartBtnRef?: ElementRef<HTMLButtonElement>;
  @ViewChildren("hudBtn") hudButtons?: QueryList<ElementRef<HTMLButtonElement>>;

  isLoopEnabled = true;
  isPlaying = false;
  isBuffering = false;
  manifestReady = false;
  needsUserStart = false;
  hudVisible = true;
  isFullscreen = false;
  errorMessage = "";
  seekFeedback = "";

  currentTime = 0;
  duration = 0;

  private previousBodyOverflow = "";
  private hlsCleanup: (() => void) | null = null;
  private wakeLock: WakeLockSentinel | null = null;
  private hudTimer: number | null = null;
  private seekTimer: number | null = null;

  private readonly onFullscreenChange = () => {
    const doc = document as WebkitFullscreenDocument;
    this.isFullscreen = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  };

  constructor(@Inject(PLATFORM_ID) private platformId: object) {
    afterNextRender(() => {
      this.initializeTvCinema();
    });
  }

  private initializeTvCinema(): void {
    this.previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("fullscreenchange", this.onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", this.onFullscreenChange);
    void this.attachAndAutoplay();
  }

  ngOnDestroy(): void {
    this.clearTimers();
    if (this.hlsCleanup) {
      this.hlsCleanup();
      this.hlsCleanup = null;
    }
    this.releaseWakeLock();
    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = this.previousBodyOverflow;
      document.removeEventListener("fullscreenchange", this.onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", this.onFullscreenChange);
    }
  }

  get progressPercent(): number {
    if (!this.duration || this.duration <= 0) return 0;
    return Math.min(100, Math.max(0, (this.currentTime / this.duration) * 100));
  }

  private async attachAndAutoplay(): Promise<void> {
    const video = this.tvVideoRef?.nativeElement;
    if (!video) return;

    if (this.hlsCleanup) {
      this.hlsCleanup();
      this.hlsCleanup = null;
    }

    this.errorMessage = "";
    this.manifestReady = false;
    this.isBuffering = true;

    this.hlsCleanup = await attachHlsStream(video, this.content.videoHlsUrl, {
      onManifestParsed: () => {
        this.manifestReady = true;
        void this.attemptUnmutedAutoplay();
      },
      onError: (msg) => {
        this.errorMessage = msg;
        this.isBuffering = false;
        this.needsUserStart = false;
      },
    });
  }

  private async attemptUnmutedAutoplay(): Promise<void> {
    const video = this.tvVideoRef?.nativeElement;
    if (!video) return;

    try {
      video.muted = false;
      await video.play();
      this.needsUserStart = false;
      this.isBuffering = false;
      this.wakeHud(3500);
      void this.acquireWakeLock();
    } catch {
      // Option B fallback: clear start screen with large focused play button
      this.isBuffering = false;
      this.needsUserStart = true;
      window.setTimeout(() => {
        this.tvStartBtnRef?.nativeElement?.focus();
      }, 40);
    }
  }

  async startFromUserGesture(): Promise<void> {
    const video = this.tvVideoRef?.nativeElement;
    if (!video) return;

    this.needsUserStart = false;
    this.errorMessage = "";
    video.currentTime = 0;
    video.muted = false;
    video.volume = 1;

    this.requestTvFullscreen();
    void this.acquireWakeLock();

    try {
      await video.play();
      this.wakeHud(3500);
    } catch {
      this.needsUserStart = true;
    }
  }

  retryLoad(): void {
    void this.attachAndAutoplay();
  }

  onStageClick(): void {
    if (this.needsUserStart || this.errorMessage) return;
    if (!this.hudVisible) {
      this.wakeHud();
    } else {
      this.togglePlay();
    }
  }

  togglePlay(): void {
    const video = this.tvVideoRef?.nativeElement;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
    this.wakeHud();
  }

  restartVideo(): void {
    const video = this.tvVideoRef?.nativeElement;
    if (!video) return;
    video.currentTime = 0;
    this.currentTime = 0;
    void video.play().catch(() => undefined);
    this.wakeHud();
  }

  toggleLoop(): void {
    this.isLoopEnabled = !this.isLoopEnabled;
    const video = this.tvVideoRef?.nativeElement;
    if (video) {
      video.loop = this.isLoopEnabled;
    }
    this.wakeHud();
  }

  toggleFullscreen(): void {
    const doc = document as WebkitFullscreenDocument;
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      if (doc.exitFullscreen) {
        void doc.exitFullscreen().catch(() => undefined);
      } else if (doc.webkitExitFullscreen) {
        void doc.webkitExitFullscreen();
      }
    } else {
      this.requestTvFullscreen();
    }
    this.wakeHud();
  }

  private requestTvFullscreen(): void {
    const root = this.tvRootRef?.nativeElement as WebkitFullscreenElement | undefined;
    if (!root) return;
    if (root.requestFullscreen) {
      void root.requestFullscreen().catch(() => undefined);
    } else if (root.webkitRequestFullscreen) {
      void root.webkitRequestFullscreen();
    }
  }

  onExitToSite(): void {
    this.releaseWakeLock();
    const doc = document as WebkitFullscreenDocument;
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      doc.exitFullscreen?.().catch(() => undefined);
    }
    this.exitTvMode.emit();
  }

  @HostListener("window:keydown", ["$event"])
  onKeydown(event: KeyboardEvent): void {
    if (this.errorMessage) return;

    const key = event.key;
    const activeEl = document.activeElement as HTMLElement | null;
    const exitStartEl = this.tvExitStartBtnRef?.nativeElement;

    if (this.needsUserStart) {
      if (key === "ArrowDown" && exitStartEl) {
        event.preventDefault();
        exitStartEl.focus();
        return;
      }
      if (key === "ArrowUp") {
        event.preventDefault();
        this.tvStartBtnRef?.nativeElement?.focus();
        return;
      }
      if (
        (key === "Enter" || key === " " || key === "MediaPlay" || key === "MediaPlayPause") &&
        activeEl !== exitStartEl
      ) {
        event.preventDefault();
        void this.startFromUserGesture();
      }
      return;
    }

    const hudBtnEls = (this.hudButtons?.toArray() ?? []).map((ref) => ref.nativeElement);
    const focusedHudIndex = activeEl ? hudBtnEls.indexOf(activeEl as HTMLButtonElement) : -1;

    if (key === "ArrowDown") {
      event.preventDefault();
      this.wakeHud();
      if (focusedHudIndex === -1 && hudBtnEls.length > 0) {
        hudBtnEls[0].focus();
      }
      return;
    }

    if (key === "ArrowUp") {
      event.preventDefault();
      if (focusedHudIndex !== -1) {
        hudBtnEls[focusedHudIndex].blur();
        this.scheduleHudHide(2000);
      } else {
        this.wakeHud();
      }
      return;
    }

    if (focusedHudIndex !== -1 && (key === "ArrowLeft" || key === "ArrowRight")) {
      event.preventDefault();
      this.wakeHud();
      // In RTL, ArrowLeft advances forward in visual row, ArrowRight goes back
      const delta = key === "ArrowLeft" ? 1 : -1;
      const nextIdx = (focusedHudIndex + delta + hudBtnEls.length) % hudBtnEls.length;
      hudBtnEls[nextIdx].focus();
      return;
    }

    if (key === "MediaPlay") {
      event.preventDefault();
      void this.tvVideoRef?.nativeElement?.play().catch(() => undefined);
      this.wakeHud();
      return;
    }

    if (key === "MediaPause") {
      event.preventDefault();
      this.tvVideoRef?.nativeElement?.pause();
      this.wakeHud();
      return;
    }

    if (key === "MediaPlayPause" || ((key === "Enter" || key === " ") && focusedHudIndex === -1)) {
      event.preventDefault();
      this.togglePlay();
      return;
    }

    if (key === "MediaFastForward" || (key === "ArrowRight" && focusedHudIndex === -1)) {
      event.preventDefault();
      this.seekBy(15);
      return;
    }

    if (key === "MediaRewind" || (key === "ArrowLeft" && focusedHudIndex === -1)) {
      event.preventDefault();
      this.seekBy(-15);
    }
  }

  private seekBy(seconds: number): void {
    const video = this.tvVideoRef?.nativeElement;
    if (!video) return;
    const max = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : this.duration;
    const target = Math.min(max || video.currentTime + seconds, Math.max(0, video.currentTime + seconds));
    video.currentTime = target;
    this.currentTime = target;
    this.seekFeedback = seconds > 0 ? `+${seconds} שניות` : `${seconds} שניות`;
    if (this.seekTimer !== null) {
      window.clearTimeout(this.seekTimer);
    }
    this.seekTimer = window.setTimeout(() => {
      this.seekFeedback = "";
    }, 900);
    this.wakeHud();
  }

  wakeHud(delayMs = 4500): void {
    this.hudVisible = true;
    this.scheduleHudHide(delayMs);
  }

  private scheduleHudHide(delayMs = 4500): void {
    if (this.hudTimer !== null) {
      window.clearTimeout(this.hudTimer);
    }
    this.hudTimer = window.setTimeout(() => {
      if (this.isPlaying) {
        this.hudVisible = false;
      }
    }, delayMs);
  }

  onPlay(): void {
    this.isPlaying = true;
    this.scheduleHudHide();
  }

  onPause(): void {
    this.isPlaying = false;
    this.hudVisible = true;
  }

  onPlaying(): void {
    this.isBuffering = false;
    this.isPlaying = true;
    this.scheduleHudHide();
  }

  onTimeUpdate(): void {
    const video = this.tvVideoRef?.nativeElement;
    if (video) {
      this.currentTime = video.currentTime;
    }
  }

  onDurationChange(): void {
    const video = this.tvVideoRef?.nativeElement;
    if (video && Number.isFinite(video.duration)) {
      this.duration = video.duration;
    }
  }

  onEnded(): void {
    if (!this.isLoopEnabled) {
      this.isPlaying = false;
      this.hudVisible = true;
    }
  }

  private async acquireWakeLock(): Promise<void> {
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    try {
      this.wakeLock = await navigator.wakeLock.request("screen");
    } catch {
      this.wakeLock = null;
    }
  }

  private releaseWakeLock(): void {
    if (this.wakeLock) {
      void this.wakeLock.release().catch(() => undefined);
      this.wakeLock = null;
    }
  }

  formatTime(totalSeconds: number): string {
    if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return "00:00";
    const sec = Math.floor(totalSeconds);
    const hours = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const rem = sec % 60;
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    if (hours > 0) {
      return `${hours}:${pad(mins)}:${pad(rem)}`;
    }
    return `${pad(mins)}:${pad(rem)}`;
  }

  private clearTimers(): void {
    if (this.hudTimer !== null) {
      window.clearTimeout(this.hudTimer);
      this.hudTimer = null;
    }
    if (this.seekTimer !== null) {
      window.clearTimeout(this.seekTimer);
      this.seekTimer = null;
    }
  }
}
