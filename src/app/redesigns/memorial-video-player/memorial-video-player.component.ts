import {
  Component,
  ElementRef,
  Inject,
  Input,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  afterNextRender,
} from "@angular/core";
import { CommonModule, isPlatformBrowser } from "@angular/common";
import { attachHlsStream } from "../hls-attach.util";

const PROGRESS_STORAGE_KEY = "gadi_video_progress_v1";
const VOLUME_STORAGE_KEY = "gadi_video_volume_v1";
const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2] as const;

interface WebkitFullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface WebkitFullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface WebkitVideoElement extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void;
}

@Component({
  selector: "app-memorial-video-player",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      #playerShell
      class="mvp-shell"
      [class.mvp-started]="hasStarted"
      [class.mvp-controls-visible]="controlsVisible || !isPlaying || isBuffering || speedMenuOpen"
      [class.mvp-fullscreen]="isFullscreen"
      [style.aspect-ratio]="aspectRatio"
      tabindex="0"
      role="region"
      [attr.aria-label]="title"
      (mousemove)="onUserActivity()"
      (mouseleave)="onMouseLeave()"
      (keydown)="onKeydown($event)"
    >
      <video
        #videoEl
        class="mvp-video"
        playsinline
        preload="metadata"
        [attr.poster]="poster"
        (play)="onPlay()"
        (pause)="onPause()"
        (waiting)="onWaiting()"
        (playing)="onPlaying()"
        (canplay)="onCanPlay()"
        (timeupdate)="onTimeUpdate()"
        (durationchange)="onDurationChange()"
        (progress)="onProgress()"
        (volumechange)="onVolumeChange()"
        (ended)="onEnded()"
      ></video>

      <!-- Pre-play poster overlay -->
      <div
        class="mvp-poster-overlay"
        *ngIf="!hasStarted && !errorMessage"
        [style.background-image]="'url(' + poster + ')'"
      >
        <div class="mvp-poster-scrim"></div>
        <div class="mvp-poster-top">
          <span class="mvp-title-chip">{{ title }}</span>
          <span class="mvp-duration-chip" *ngIf="durationLabel">{{ durationLabel }}</span>
        </div>

        <button
          type="button"
          class="mvp-big-play"
          (click)="startPlayback(resumeTime !== null ? resumeTime : 0)"
          aria-label="הפעל סרטון הנצחה"
        >
          <span class="mvp-big-play-ring" aria-hidden="true"></span>
          <svg viewBox="0 0 24 24" width="38" height="38" fill="currentColor" aria-hidden="true">
            <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11-6.86a1 1 0 0 0 0-1.7l-11-6.86A1 1 0 0 0 8 5.14Z" />
          </svg>
        </button>

        <div class="mvp-resume-bar" *ngIf="resumeTime !== null">
          <button type="button" class="mvp-resume-btn primary" (click)="startPlayback(resumeTime)">
            להמשיך מדקה {{ formatTime(resumeTime) }}
          </button>
          <button type="button" class="mvp-resume-btn" (click)="startPlayback(0)">
            מההתחלה
          </button>
        </div>
      </div>

      <!-- Tap / click surface during active playback -->
      <div
        class="mvp-gesture-layer"
        *ngIf="hasStarted && !errorMessage"
        (click)="onSurfaceClick($event)"
        (dblclick)="onSurfaceDoubleClick($event)"
      ></div>

      <!-- Seek feedback toast -->
      <div
        class="mvp-seek-toast"
        *ngIf="seekFeedback"
        [class.left]="seekFeedback.dir === 'back'"
        [class.right]="seekFeedback.dir === 'forward'"
        aria-live="polite"
      >
        {{ seekFeedback.label }}
      </div>

      <!-- Buffering spinner -->
      <div class="mvp-spinner-wrap" *ngIf="hasStarted && isBuffering && !errorMessage" aria-label="טוען...">
        <div class="mvp-spinner"></div>
      </div>

      <!-- Error state -->
      <div class="mvp-error-overlay" *ngIf="errorMessage" role="alert">
        <p class="mvp-error-text">{{ errorMessage }}</p>
        <button type="button" class="mvp-retry-btn" (click)="retryStream()">נסה שוב</button>
      </div>

      <!-- Custom glassmorphic control bar -->
      <div
        class="mvp-controls"
        *ngIf="hasStarted && !errorMessage"
        (click)="$event.stopPropagation()"
        (mouseenter)="hoveringControls = true"
        (mouseleave)="hoveringControls = false"
      >
        <!-- Scrub bar (LTR so timeline runs left-to-right naturally) -->
        <div
          #progressTrack
          class="mvp-progress-wrap"
          dir="ltr"
          role="slider"
          aria-label="התקדמות הסרטון"
          [attr.aria-valuemin]="0"
          [attr.aria-valuemax]="duration || 0"
          [attr.aria-valuenow]="currentTime"
          [attr.aria-valuetext]="formatTime(currentTime) + ' מתוך ' + formatTime(duration)"
          tabindex="0"
          (pointerdown)="onScrubPointerDown($event)"
          (pointermove)="onScrubPointerMove($event)"
          (pointerup)="onScrubPointerUp($event)"
          (pointercancel)="onScrubPointerUp($event)"
          (mousemove)="onScrubHover($event)"
          (mouseleave)="hoverTime = null"
        >
          <div class="mvp-hover-time" *ngIf="hoverTime !== null" [style.left.%]="hoverPercent">
            {{ formatTime(hoverTime) }}
          </div>
          <div class="mvp-progress-rail">
            <div class="mvp-progress-buffered" [style.width.%]="bufferedPercent"></div>
            <div class="mvp-progress-filled" [style.width.%]="progressPercent"></div>
            <div class="mvp-progress-thumb" [style.left.%]="progressPercent"></div>
          </div>
        </div>

        <div class="mvp-bar-row" dir="ltr">
          <div class="mvp-bar-group">
            <button
              type="button"
              class="mvp-ctrl-btn"
              (click)="togglePlay()"
              [attr.aria-label]="isPlaying ? 'השהיה' : 'הפעלה'"
              [title]="isPlaying ? 'השהיה (רווח)' : 'הפעלה (רווח)'"
            >
              <svg *ngIf="!isPlaying" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11-6.86a1 1 0 0 0 0-1.7l-11-6.86A1 1 0 0 0 8 5.14Z" />
              </svg>
              <svg *ngIf="isPlaying" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                <rect x="6" y="4" width="4.5" height="16" rx="1.2" />
                <rect x="13.5" y="4" width="4.5" height="16" rx="1.2" />
              </svg>
            </button>

            <button
              type="button"
              class="mvp-ctrl-btn"
              (click)="seekBy(-10)"
              aria-label="אחורה 10 שניות"
              title="אחורה 10 שניות"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
                <text x="12" y="15.5" font-size="7.5" fill="currentColor" stroke="none" text-anchor="middle" font-weight="700">10</text>
              </svg>
            </button>

            <button
              type="button"
              class="mvp-ctrl-btn"
              (click)="seekBy(10)"
              aria-label="קדימה 10 שניות"
              title="קדימה 10 שניות"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
                <path d="M21 3v5h-5" />
                <text x="12" y="15.5" font-size="7.5" fill="currentColor" stroke="none" text-anchor="middle" font-weight="700">10</text>
              </svg>
            </button>

            <div class="mvp-volume-group">
              <button
                type="button"
                class="mvp-ctrl-btn"
                (click)="toggleMute()"
                [attr.aria-label]="isMuted || volume === 0 ? 'ביטול השתקה' : 'השתקה'"
                [title]="isMuted || volume === 0 ? 'ביטול השתקה (M)' : 'השתקה (M)'"
              >
                <svg *ngIf="isMuted || volume === 0" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                  <path d="m22 9-6 6" />
                  <path d="m16 9 6 6" />
                </svg>
                <svg *ngIf="!isMuted && volume > 0 && volume < 0.5" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
                <svg *ngIf="!isMuted && volume >= 0.5" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              </button>
              <input
                type="range"
                class="mvp-volume-slider"
                min="0"
                max="1"
                step="0.02"
                [value]="isMuted ? 0 : volume"
                (input)="onVolumeInput($event)"
                aria-label="עוצמת שמע"
              />
            </div>

            <span class="mvp-time">
              {{ formatTime(currentTime) }}
              <span class="mvp-time-sep">/</span>
              {{ duration > 0 ? formatTime(duration) : durationLabel }}
            </span>
          </div>

          <div class="mvp-bar-group">
            <div class="mvp-speed-wrap">
              <button
                type="button"
                class="mvp-ctrl-btn mvp-speed-btn"
                (click)="speedMenuOpen = !speedMenuOpen"
                [attr.aria-expanded]="speedMenuOpen"
                aria-label="מהירות ניגון"
                title="מהירות ניגון"
              >
                {{ playbackRate }}×
              </button>
              <div class="mvp-speed-menu" *ngIf="speedMenuOpen" role="menu">
                <button
                  type="button"
                  *ngFor="let rate of speedOptions"
                  class="mvp-speed-option"
                  [class.active]="playbackRate === rate"
                  (click)="setPlaybackRate(rate)"
                  role="menuitemradio"
                  [attr.aria-checked]="playbackRate === rate"
                >
                  {{ rate }}×
                </button>
              </div>
            </div>

            <button
              type="button"
              class="mvp-ctrl-btn"
              *ngIf="pipSupported"
              (click)="togglePip()"
              aria-label="תמונה בתוך תמונה"
              title="תמונה בתוך תמונה"
            >
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <rect x="11" y="11" width="8" height="6" rx="1" fill="currentColor" />
              </svg>
            </button>

            <a
              *ngIf="downloadUrl"
              class="mvp-ctrl-btn"
              [href]="downloadUrl"
              [attr.download]="downloadFilename"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="הורדת הסרטון לצפייה אופליין"
              title="הורדת הסרטון לצפייה אופליין (MP4)"
            >
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </a>

            <button
              type="button"
              class="mvp-ctrl-btn"
              (click)="toggleFullscreen()"
              [attr.aria-label]="isFullscreen ? 'יציאה ממסך מלא' : 'מסך מלא'"
              [title]="isFullscreen ? 'יציאה ממסך מלא (F)' : 'מסך מלא (F)'"
            >
              <svg *ngIf="!isFullscreen" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
                <path d="M3 16v3a2 2 0 0 0 2 2h3" />
                <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
              </svg>
              <svg *ngIf="isFullscreen" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 14h6v6" />
                <path d="M20 10h-6V4" />
                <path d="M14 10l7-7" />
                <path d="M3 21l7-7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .mvp-shell {
        position: relative;
        width: 100%;
        background: #060403;
        border-radius: 10px;
        overflow: hidden;
        outline: none;
        user-select: none;
        font-family: "Heebo", "Segoe UI", "Arial Hebrew", Arial, sans-serif;
        color: #f3eadc;
      }

      .mvp-shell:focus-visible {
        box-shadow: 0 0 0 2px rgba(226, 167, 83, 0.75);
      }

      .mvp-shell.mvp-fullscreen {
        border-radius: 0;
        width: 100vw;
        height: 100vh;
        aspect-ratio: auto !important;
      }

      .mvp-video {
        width: 100%;
        height: 100%;
        display: block;
        object-fit: contain;
        background: #000;
      }

      /* Poster overlay */
      .mvp-poster-overlay {
        position: absolute;
        inset: 0;
        background-size: cover;
        background-position: center 25%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        z-index: 4;
      }

      .mvp-poster-scrim {
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at center, rgba(14, 11, 9, 0.18) 0%, rgba(10, 8, 6, 0.68) 72%, rgba(8, 6, 5, 0.85) 100%),
          linear-gradient(to bottom, rgba(10, 8, 6, 0.65) 0%, transparent 32%, rgba(10, 8, 6, 0.82) 100%);
      }

      .mvp-poster-top {
        position: absolute;
        top: 16px;
        right: 16px;
        left: 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        z-index: 2;
      }

      .mvp-title-chip {
        background: rgba(14, 11, 9, 0.74);
        border: 1px solid rgba(226, 167, 83, 0.28);
        color: #f3e4c6;
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        padding: 6px 14px;
        border-radius: 999px;
        font-size: 0.92rem;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .mvp-duration-chip {
        direction: ltr;
        background: rgba(14, 11, 9, 0.78);
        border: 1px solid rgba(224, 214, 200, 0.22);
        color: #e8cea2;
        padding: 5px 11px;
        border-radius: 999px;
        font-size: 0.84rem;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
      }

      .mvp-big-play {
        position: relative;
        z-index: 2;
        width: 88px;
        height: 88px;
        border-radius: 50%;
        border: 2px solid rgba(240, 190, 116, 0.85);
        background: radial-gradient(circle at 35% 30%, #f0be74 0%, #e2a753 65%, #b97d2f 100%);
        color: #0e0b09;
        display: grid;
        place-items: center;
        padding-left: 4px;
        cursor: pointer;
        box-shadow: 0 12px 38px rgba(0, 0, 0, 0.65), 0 0 36px rgba(226, 167, 83, 0.42);
        transition: transform 0.22s ease, box-shadow 0.22s ease;
      }

      .mvp-big-play:hover,
      .mvp-big-play:focus-visible {
        transform: scale(1.08);
        box-shadow: 0 16px 46px rgba(0, 0, 0, 0.72), 0 0 48px rgba(240, 190, 116, 0.65);
        outline: none;
      }

      .mvp-big-play-ring {
        position: absolute;
        inset: -10px;
        border-radius: 50%;
        border: 1px solid rgba(226, 167, 83, 0.45);
        animation: mvpPulse 2.4s ease-out infinite;
        pointer-events: none;
      }

      @keyframes mvpPulse {
        0% {
          transform: scale(0.95);
          opacity: 0.7;
        }
        100% {
          transform: scale(1.28);
          opacity: 0;
        }
      }

      .mvp-resume-bar {
        position: absolute;
        bottom: 20px;
        z-index: 2;
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        justify-content: center;
        padding: 0 14px;
      }

      .mvp-resume-btn {
        background: rgba(14, 11, 9, 0.8);
        border: 1px solid rgba(226, 167, 83, 0.38);
        color: #f0e4d2;
        padding: 8px 16px;
        border-radius: 999px;
        font-size: 0.88rem;
        font-weight: 500;
        cursor: pointer;
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
      }

      .mvp-resume-btn.primary {
        background: rgba(226, 167, 83, 0.92);
        border-color: #f0be74;
        color: #0e0b09;
        font-weight: 700;
      }

      .mvp-resume-btn:hover {
        border-color: #f0be74;
        background: rgba(33, 25, 18, 0.92);
        color: #f8e8c8;
      }

      .mvp-resume-btn.primary:hover {
        background: #f0be74;
        color: #0e0b09;
      }

      /* Active playback gesture layer */
      .mvp-gesture-layer {
        position: absolute;
        inset: 0;
        z-index: 2;
        cursor: pointer;
      }

      .mvp-seek-toast {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        z-index: 5;
        background: rgba(14, 11, 9, 0.84);
        border: 1px solid rgba(226, 167, 83, 0.45);
        color: #f4e4c1;
        padding: 10px 18px;
        border-radius: 999px;
        font-size: 1rem;
        font-weight: 700;
        pointer-events: none;
        backdrop-filter: blur(8px);
      }

      .mvp-seek-toast.left {
        left: 12%;
      }

      .mvp-seek-toast.right {
        right: 12%;
      }

      /* Spinner */
      .mvp-spinner-wrap {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        pointer-events: none;
        z-index: 5;
      }

      .mvp-spinner {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        border: 3px solid rgba(226, 167, 83, 0.25);
        border-top-color: #e2a753;
        animation: mvpSpin 0.85s linear infinite;
      }

      @keyframes mvpSpin {
        to {
          transform: rotate(360deg);
        }
      }

      /* Error overlay */
      .mvp-error-overlay {
        position: absolute;
        inset: 0;
        background: rgba(10, 8, 6, 0.92);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 16px;
        padding: 24px;
        text-align: center;
        z-index: 6;
      }

      .mvp-error-text {
        margin: 0;
        color: #f0dfcc;
        font-size: 1.05rem;
      }

      .mvp-retry-btn {
        background: #e2a753;
        color: #0e0b09;
        border: none;
        border-radius: 999px;
        padding: 10px 22px;
        font-weight: 700;
        cursor: pointer;
      }

      .mvp-retry-btn:hover {
        background: #f0be74;
      }

      /* Bottom controls bar */
      .mvp-controls {
        position: absolute;
        right: 0;
        left: 0;
        bottom: 0;
        z-index: 6;
        padding: 28px 14px 10px;
        background: linear-gradient(to top, rgba(8, 6, 5, 0.94) 0%, rgba(14, 11, 9, 0.72) 55%, transparent 100%);
        opacity: 0;
        transform: translateY(8px);
        transition: opacity 0.24s ease, transform 0.24s ease;
        pointer-events: none;
      }

      .mvp-shell.mvp-controls-visible .mvp-controls {
        opacity: 1;
        transform: translateY(0);
        pointer-events: auto;
      }

      .mvp-progress-wrap {
        position: relative;
        height: 22px;
        display: flex;
        align-items: center;
        cursor: pointer;
        touch-action: none;
        outline: none;
      }

      .mvp-hover-time {
        position: absolute;
        bottom: 24px;
        transform: translateX(-50%);
        background: rgba(14, 11, 9, 0.92);
        border: 1px solid rgba(226, 167, 83, 0.45);
        color: #f3e4c6;
        padding: 2px 7px;
        border-radius: 5px;
        font-size: 0.74rem;
        font-variant-numeric: tabular-nums;
        pointer-events: none;
      }

      .mvp-progress-rail {
        position: relative;
        width: 100%;
        height: 5px;
        background: rgba(255, 244, 224, 0.22);
        border-radius: 999px;
        transition: height 0.15s ease;
      }

      .mvp-progress-wrap:hover .mvp-progress-rail {
        height: 7px;
      }

      .mvp-progress-buffered {
        position: absolute;
        inset: 0 auto 0 0;
        background: rgba(255, 244, 224, 0.34);
        border-radius: 999px;
      }

      .mvp-progress-filled {
        position: absolute;
        inset: 0 auto 0 0;
        background: linear-gradient(90deg, #cf8f3a 0%, #f0be74 100%);
        border-radius: 999px;
      }

      .mvp-progress-thumb {
        position: absolute;
        top: 50%;
        width: 13px;
        height: 13px;
        border-radius: 50%;
        background: #f5cd8a;
        border: 2px solid #0e0b09;
        transform: translate(-50%, -50%) scale(0.9);
        box-shadow: 0 0 10px rgba(226, 167, 83, 0.65);
        transition: transform 0.15s ease;
      }

      .mvp-progress-wrap:hover .mvp-progress-thumb {
        transform: translate(-50%, -50%) scale(1.15);
      }

      .mvp-bar-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-top: 2px;
      }

      .mvp-bar-group {
        display: flex;
        align-items: center;
        gap: 4px;
        min-width: 0;
      }

      .mvp-ctrl-btn {
        background: transparent;
        border: none;
        color: #f3eadc;
        width: 36px;
        height: 36px;
        border-radius: 8px;
        display: grid;
        place-items: center;
        cursor: pointer;
        padding: 0;
        text-decoration: none;
        transition: background-color 0.18s ease, color 0.18s ease;
      }

      .mvp-ctrl-btn:hover,
      .mvp-ctrl-btn:focus-visible {
        background: rgba(226, 167, 83, 0.18);
        color: #f5cd8a;
        outline: none;
      }

      .mvp-volume-group {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .mvp-volume-slider {
        width: 0;
        opacity: 0;
        accent-color: #e2a753;
        cursor: pointer;
        transition: width 0.2s ease, opacity 0.2s ease;
      }

      .mvp-volume-group:hover .mvp-volume-slider,
      .mvp-volume-group:focus-within .mvp-volume-slider {
        width: 72px;
        opacity: 1;
      }

      .mvp-time {
        font-size: 0.82rem;
        font-variant-numeric: tabular-nums;
        color: #e6dac8;
        margin-left: 6px;
        white-space: nowrap;
      }

      .mvp-time-sep {
        color: rgba(224, 214, 200, 0.5);
        margin: 0 3px;
      }

      .mvp-speed-wrap {
        position: relative;
      }

      .mvp-speed-btn {
        width: auto;
        min-width: 40px;
        padding: 0 8px;
        font-size: 0.8rem;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }

      .mvp-speed-menu {
        position: absolute;
        bottom: 42px;
        right: 0;
        background: rgba(18, 13, 10, 0.96);
        border: 1px solid rgba(226, 167, 83, 0.34);
        border-radius: 10px;
        padding: 4px;
        display: flex;
        flex-direction: column;
        min-width: 76px;
        backdrop-filter: blur(10px);
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.65);
      }

      .mvp-speed-option {
        background: transparent;
        border: none;
        color: #e6dac8;
        padding: 6px 10px;
        border-radius: 6px;
        text-align: center;
        font-size: 0.82rem;
        cursor: pointer;
        font-variant-numeric: tabular-nums;
      }

      .mvp-speed-option:hover {
        background: rgba(226, 167, 83, 0.16);
      }

      .mvp-speed-option.active {
        background: #e2a753;
        color: #0e0b09;
        font-weight: 700;
      }

      @media (max-width: 576px) {
        .mvp-poster-top {
          top: 10px;
          right: 10px;
          left: 10px;
        }
        .mvp-title-chip {
          font-size: 0.78rem;
          padding: 4px 10px;
        }
        .mvp-duration-chip {
          font-size: 0.74rem;
          padding: 4px 8px;
        }
        .mvp-big-play {
          width: 68px;
          height: 68px;
        }
        .mvp-big-play svg {
          width: 30px;
          height: 30px;
        }
        .mvp-volume-slider {
          display: none;
        }
        .mvp-controls {
          padding: 20px 8px 6px;
        }
        .mvp-ctrl-btn {
          width: 32px;
          height: 32px;
        }
        .mvp-time {
          font-size: 0.74rem;
          margin-left: 2px;
        }
        .mvp-resume-bar {
          bottom: 12px;
        }
        .mvp-resume-btn {
          font-size: 0.78rem;
          padding: 6px 12px;
        }
      }
    `,
  ],
})
export class MemorialVideoPlayerComponent implements OnDestroy {
  @Input() src = "";
  @Input() poster = "";
  @Input() title = "";
  @Input() durationLabel = "";
  @Input() aspectRatio = "5 / 4";
  @Input() downloadUrl = "";
  @Input() downloadFilename = "gadi-rahamim-memorial-film.mp4";

  @ViewChild("playerShell") playerShellRef?: ElementRef<HTMLDivElement>;
  @ViewChild("videoEl") videoRef?: ElementRef<HTMLVideoElement>;
  @ViewChild("progressTrack") progressTrackRef?: ElementRef<HTMLDivElement>;

  readonly speedOptions = SPEED_OPTIONS;

  hasStarted = false;
  isPlaying = false;
  isBuffering = false;
  isMuted = false;
  isFullscreen = false;
  pipSupported = false;
  speedMenuOpen = false;
  controlsVisible = true;
  hoveringControls = false;

  volume = 1;
  playbackRate = 1;
  currentTime = 0;
  duration = 0;
  bufferedPercent = 0;
  hoverTime: number | null = null;
  hoverPercent = 0;
  resumeTime: number | null = null;
  errorMessage = "";
  seekFeedback: { dir: "back" | "forward"; label: string } | null = null;

  private hlsCleanup: (() => void) | null = null;
  private isAttached = false;
  private pendingStartTime: number | null = null;
  private hideControlsTimer: number | null = null;
  private seekFeedbackTimer: number | null = null;
  private lastSavedSecond = 0;
  private isScrubbing = false;
  private clickTimer: number | null = null;

  private readonly onFullscreenChange = () => {
    const doc = document as WebkitFullscreenDocument;
    this.isFullscreen = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  };

  constructor(@Inject(PLATFORM_ID) private platformId: object) {
    afterNextRender(() => {
      this.initBrowserState();
    });
  }

  private initBrowserState(): void {
    this.pipSupported = Boolean(
      typeof document !== "undefined" &&
        "pictureInPictureEnabled" in document &&
        document.pictureInPictureEnabled
    );

    try {
      const savedVolume = window.localStorage.getItem(VOLUME_STORAGE_KEY);
      if (savedVolume !== null) {
        const parsed = parseFloat(savedVolume);
        if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) {
          this.volume = parsed;
        }
      }

      const savedProgress = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (savedProgress !== null) {
        const parsed = parseFloat(savedProgress);
        if (!Number.isNaN(parsed) && parsed > 15) {
          this.resumeTime = parsed;
        }
      }
    } catch {
      // Ignore storage restrictions
    }

    document.addEventListener("fullscreenchange", this.onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", this.onFullscreenChange);
  }

  ngOnDestroy(): void {
    this.clearTimers();
    if (this.hlsCleanup) {
      this.hlsCleanup();
      this.hlsCleanup = null;
    }
    if (isPlatformBrowser(this.platformId)) {
      document.removeEventListener("fullscreenchange", this.onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", this.onFullscreenChange);
    }
  }

  get progressPercent(): number {
    if (!this.duration || this.duration <= 0) return 0;
    return Math.min(100, Math.max(0, (this.currentTime / this.duration) * 100));
  }

  async startPlayback(startAt = 0): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) return;
    const video = this.videoRef?.nativeElement;
    if (!video) return;

    this.hasStarted = true;
    this.errorMessage = "";
    this.isBuffering = true;
    this.controlsVisible = true;
    this.pendingStartTime = startAt > 0 ? startAt : 0;
    video.volume = this.volume;
    video.muted = this.isMuted;

    this.setupMediaSession();

    if (!this.isAttached) {
      const lacksMse = typeof window.MediaSource === "undefined";
      const hasNativeHls = Boolean(video.canPlayType("application/vnd.apple.mpegurl"));
      if (lacksMse && hasNativeHls) {
        this.attachNativeHlsSync(video);
        return;
      }
      await this.attachStream();
    } else {
      if (this.pendingStartTime > 0 && Number.isFinite(video.duration)) {
        video.currentTime = Math.min(this.pendingStartTime, Math.max(0, video.duration - 2));
        this.pendingStartTime = null;
      }
      void video.play().catch(() => {
        this.isBuffering = false;
      });
    }
  }

  private attachNativeHlsSync(video: HTMLVideoElement): void {
    if (this.hlsCleanup) {
      this.hlsCleanup();
      this.hlsCleanup = null;
    }

    const onLoaded = () => {
      if (this.pendingStartTime !== null && this.pendingStartTime > 0) {
        video.currentTime = this.pendingStartTime;
        this.pendingStartTime = null;
      }
      video.playbackRate = this.playbackRate;
    };
    const onNativeError = () => {
      this.errorMessage = "לא הצלחנו לטעון את הסרטון כרגע. נסו שוב.";
      this.isBuffering = false;
      this.isPlaying = false;
    };

    video.addEventListener("loadedmetadata", onLoaded, { once: true });
    video.addEventListener("error", onNativeError);
    video.src = this.src;
    video.load();
    this.isAttached = true;

    this.hlsCleanup = () => {
      video.removeEventListener("loadedmetadata", onLoaded);
      video.removeEventListener("error", onNativeError);
      video.removeAttribute("src");
      video.load();
    };

    void video.play().catch(() => {
      this.isBuffering = false;
    });
  }

  private async attachStream(): Promise<void> {
    const video = this.videoRef?.nativeElement;
    if (!video) return;

    if (this.hlsCleanup) {
      this.hlsCleanup();
      this.hlsCleanup = null;
    }

    this.isAttached = true;
    this.hlsCleanup = await attachHlsStream(video, this.src, {
      onManifestParsed: () => {
        if (this.pendingStartTime !== null && this.pendingStartTime > 0) {
          video.currentTime = this.pendingStartTime;
          this.pendingStartTime = null;
        }
        video.playbackRate = this.playbackRate;
        void video.play().catch(() => {
          this.isBuffering = false;
        });
      },
      onError: (msg) => {
        this.errorMessage = msg;
        this.isBuffering = false;
        this.isPlaying = false;
      },
    });
  }

  retryStream(): void {
    this.errorMessage = "";
    this.isAttached = false;
    void this.startPlayback(this.currentTime > 5 ? this.currentTime : 0);
  }

  private setupMediaSession(): void {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      const absPoster = new URL(this.poster, window.location.href).toString();
      navigator.mediaSession.metadata = new MediaMetadata({
        title: this.title,
        artist: 'לזכרו של סמ"ש גד (גדי) רחמים ז"ל',
        artwork: [{ src: absPoster, sizes: "1024x576", type: "image/jpeg" }],
      });
      navigator.mediaSession.setActionHandler("play", () => this.togglePlay(true));
      navigator.mediaSession.setActionHandler("pause", () => this.togglePlay(false));
      navigator.mediaSession.setActionHandler("seekbackward", () => this.seekBy(-10));
      navigator.mediaSession.setActionHandler("seekforward", () => this.seekBy(10));
    } catch {
      // Ignore unsupported MediaSession actions
    }
  }

  togglePlay(forcePlay?: boolean): void {
    const video = this.videoRef?.nativeElement;
    if (!video) return;

    this.speedMenuOpen = false;
    const shouldPlay = forcePlay !== undefined ? forcePlay : video.paused;
    if (shouldPlay) {
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
    this.onUserActivity();
  }

  seekBy(seconds: number): void {
    const video = this.videoRef?.nativeElement;
    if (!video) return;

    const max = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : this.duration;
    const target = Math.min(max || video.currentTime + seconds, Math.max(0, video.currentTime + seconds));
    video.currentTime = target;
    this.currentTime = target;

    const dir = seconds < 0 ? "back" : "forward";
    const label = seconds < 0 ? `${seconds} שניות` : `+${seconds} שניות`;
    this.showSeekFeedback(dir, label);
    this.onUserActivity();
  }

  private showSeekFeedback(dir: "back" | "forward", label: string): void {
    this.seekFeedback = { dir, label };
    if (this.seekFeedbackTimer !== null) {
      window.clearTimeout(this.seekFeedbackTimer);
    }
    this.seekFeedbackTimer = window.setTimeout(() => {
      this.seekFeedback = null;
    }, 650);
  }

  toggleMute(): void {
    const video = this.videoRef?.nativeElement;
    if (!video) return;
    if (video.muted || video.volume === 0) {
      video.muted = false;
      if (video.volume === 0) {
        video.volume = 0.8;
        this.volume = 0.8;
      }
      this.isMuted = false;
    } else {
      video.muted = true;
      this.isMuted = true;
    }
    this.onUserActivity();
  }

  onVolumeInput(event: Event): void {
    const video = this.videoRef?.nativeElement;
    const target = event.target as HTMLInputElement;
    const val = parseFloat(target.value);
    if (!video || Number.isNaN(val)) return;

    video.volume = val;
    video.muted = val === 0;
    this.volume = val;
    this.isMuted = val === 0;

    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(val));
    } catch {
      // Ignore storage errors
    }
  }

  setPlaybackRate(rate: number): void {
    const video = this.videoRef?.nativeElement;
    this.playbackRate = rate;
    this.speedMenuOpen = false;
    if (video) {
      video.playbackRate = rate;
    }
    this.onUserActivity();
  }

  async togglePip(): Promise<void> {
    const video = this.videoRef?.nativeElement;
    if (!video || !this.pipSupported) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Ignore PiP rejection
    }
  }

  toggleFullscreen(): void {
    const shell = this.playerShellRef?.nativeElement as WebkitFullscreenElement | undefined;
    const video = this.videoRef?.nativeElement as WebkitVideoElement | undefined;
    const doc = document as WebkitFullscreenDocument;

    if (!shell) return;

    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      if (doc.exitFullscreen) {
        void doc.exitFullscreen().catch(() => undefined);
      } else if (doc.webkitExitFullscreen) {
        void doc.webkitExitFullscreen();
      }
      return;
    }

    if (shell.requestFullscreen) {
      void shell.requestFullscreen().catch(() => {
        video?.webkitEnterFullscreen?.();
      });
    } else if (shell.webkitRequestFullscreen) {
      void shell.webkitRequestFullscreen();
    } else if (video?.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    }
  }

  onSurfaceClick(event: MouseEvent): void {
    this.speedMenuOpen = false;
    if (this.clickTimer !== null) {
      window.clearTimeout(this.clickTimer);
      this.clickTimer = null;
      return;
    }
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    void rect;
    this.clickTimer = window.setTimeout(() => {
      this.clickTimer = null;
      this.togglePlay();
    }, 210);
  }

  onSurfaceDoubleClick(event: MouseEvent): void {
    if (this.clickTimer !== null) {
      window.clearTimeout(this.clickTimer);
      this.clickTimer = null;
    }
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width;
    if (relX < 0.35) {
      this.seekBy(-10);
    } else if (relX > 0.65) {
      this.seekBy(10);
    } else {
      this.toggleFullscreen();
    }
  }

  onScrubPointerDown(event: PointerEvent): void {
    this.isScrubbing = true;
    const el = this.progressTrackRef?.nativeElement;
    el?.setPointerCapture?.(event.pointerId);
    this.applyScrubFromClientX(event.clientX);
  }

  onScrubPointerMove(event: PointerEvent): void {
    if (!this.isScrubbing) return;
    this.applyScrubFromClientX(event.clientX);
  }

  onScrubPointerUp(event: PointerEvent): void {
    if (!this.isScrubbing) return;
    this.isScrubbing = false;
    const el = this.progressTrackRef?.nativeElement;
    el?.releasePointerCapture?.(event.pointerId);
    this.applyScrubFromClientX(event.clientX);
  }

  onScrubHover(event: MouseEvent): void {
    const el = this.progressTrackRef?.nativeElement;
    if (!el || !this.duration) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    this.hoverPercent = ratio * 100;
    this.hoverTime = ratio * this.duration;
  }

  private applyScrubFromClientX(clientX: number): void {
    const el = this.progressTrackRef?.nativeElement;
    const video = this.videoRef?.nativeElement;
    if (!el || !video || !this.duration) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const target = ratio * this.duration;
    video.currentTime = target;
    this.currentTime = target;
    this.hoverPercent = ratio * 100;
    this.hoverTime = target;
    this.onUserActivity();
  }

  onKeydown(event: KeyboardEvent): void {
    if (!this.hasStarted) return;
    const key = event.key.toLowerCase();
    if (key === " " || key === "k") {
      event.preventDefault();
      this.togglePlay();
    } else if (key === "arrowleft" || key === "j") {
      event.preventDefault();
      this.seekBy(-10);
    } else if (key === "arrowright" || key === "l") {
      event.preventDefault();
      this.seekBy(10);
    } else if (key === "arrowup") {
      event.preventDefault();
      this.adjustVolume(0.1);
    } else if (key === "arrowdown") {
      event.preventDefault();
      this.adjustVolume(-0.1);
    } else if (key === "m") {
      event.preventDefault();
      this.toggleMute();
    } else if (key === "f") {
      event.preventDefault();
      this.toggleFullscreen();
    }
  }

  private adjustVolume(delta: number): void {
    const video = this.videoRef?.nativeElement;
    if (!video) return;
    const next = Math.min(1, Math.max(0, video.volume + delta));
    video.volume = next;
    video.muted = next === 0;
    this.volume = next;
    this.isMuted = next === 0;
  }

  onUserActivity(): void {
    this.controlsVisible = true;
    this.scheduleHideControls();
  }

  onMouseLeave(): void {
    this.hoveringControls = false;
    if (this.isPlaying && !this.speedMenuOpen) {
      this.scheduleHideControls(800);
    }
  }

  private scheduleHideControls(delayMs = 3000): void {
    if (this.hideControlsTimer !== null) {
      window.clearTimeout(this.hideControlsTimer);
    }
    this.hideControlsTimer = window.setTimeout(() => {
      if (this.isPlaying && !this.hoveringControls && !this.speedMenuOpen && !this.isScrubbing) {
        this.controlsVisible = false;
      }
    }, delayMs);
  }

  onPlay(): void {
    this.isPlaying = true;
    this.scheduleHideControls();
  }

  onPause(): void {
    this.isPlaying = false;
    this.controlsVisible = true;
  }

  onWaiting(): void {
    this.isBuffering = true;
  }

  onPlaying(): void {
    this.isBuffering = false;
    this.isPlaying = true;
    this.scheduleHideControls();
  }

  onCanPlay(): void {
    this.isBuffering = false;
  }

  onDurationChange(): void {
    const video = this.videoRef?.nativeElement;
    if (!video || !Number.isFinite(video.duration)) return;
    this.duration = video.duration;
    if (this.resumeTime !== null && this.resumeTime >= this.duration - 30) {
      this.resumeTime = null;
      try {
        window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
      } catch {
        // Ignore
      }
    }
  }

  onTimeUpdate(): void {
    const video = this.videoRef?.nativeElement;
    if (!video) return;
    this.currentTime = video.currentTime;

    if (Math.abs(this.currentTime - this.lastSavedSecond) >= 5) {
      this.lastSavedSecond = this.currentTime;
      try {
        if (this.duration > 0 && this.currentTime > 15 && this.currentTime < this.duration - 30) {
          window.localStorage.setItem(PROGRESS_STORAGE_KEY, String(Math.floor(this.currentTime)));
        } else if (this.duration > 0 && this.currentTime >= this.duration - 30) {
          window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
        }
      } catch {
        // Ignore storage errors
      }
    }
  }

  onProgress(): void {
    const video = this.videoRef?.nativeElement;
    if (!video || !video.duration || video.buffered.length === 0) return;
    const end = video.buffered.end(video.buffered.length - 1);
    this.bufferedPercent = Math.min(100, Math.max(0, (end / video.duration) * 100));
  }

  onVolumeChange(): void {
    const video = this.videoRef?.nativeElement;
    if (!video) return;
    this.volume = video.volume;
    this.isMuted = video.muted;
  }

  onEnded(): void {
    this.isPlaying = false;
    this.controlsVisible = true;
    this.resumeTime = null;
    try {
      window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
    } catch {
      // Ignore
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
    if (this.hideControlsTimer !== null) {
      window.clearTimeout(this.hideControlsTimer);
      this.hideControlsTimer = null;
    }
    if (this.seekFeedbackTimer !== null) {
      window.clearTimeout(this.seekFeedbackTimer);
      this.seekFeedbackTimer = null;
    }
    if (this.clickTimer !== null) {
      window.clearTimeout(this.clickTimer);
      this.clickTimer = null;
    }
  }
}
