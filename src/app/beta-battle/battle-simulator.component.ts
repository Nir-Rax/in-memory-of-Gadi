import {
  Component,
  ElementRef,
  HostListener,
  Inject,
  Input,
  OnChanges,
  OnDestroy,
  PLATFORM_ID,
  QueryList,
  SimpleChanges,
  ViewChildren,
  afterNextRender,
} from "@angular/core";
import { CommonModule, isPlatformBrowser } from "@angular/common";
import { BattleTimelineStop } from "./battle-data";
import { BattleMapComponent } from "./battle-map.component";

export type SimMode = "stage" | "scrolly" | "storymap";

interface SimModeOption {
  id: SimMode;
  title: string;
  subtitle: string;
  icon: string;
}

@Component({
  selector: "app-battle-simulator",
  standalone: true,
  imports: [CommonModule, BattleMapComponent],
  template: `
    <div class="bs-root" dir="rtl">
      <!-- 3-Option UX Model Switcher -->
      <div class="bs-mode-bar" role="tablist" aria-label="בחירת מודל תצוגה להדמיית הקרב">
        <button
          type="button"
          role="tab"
          class="bs-mode-tab"
          *ngFor="let opt of modeOptions"
          [class.active]="mode === opt.id"
          [attr.aria-selected]="mode === opt.id"
          (click)="setMode(opt.id)"
        >
          <span class="bs-mode-top">
            <i class="fas" [ngClass]="opt.icon" aria-hidden="true"></i>
            <span class="bs-mode-title">{{ opt.title }}</span>
          </span>
          <span class="bs-mode-sub">{{ opt.subtitle }}</span>
        </button>
      </div>

      <!-- MODEL 1: Full-Width Cinema Stage + Scrubber + Bottom Transport Controls -->
      <div class="bs-stage" *ngIf="mode === 'stage' && activeStop">
        <div class="bs-stage-map-frame">
          <app-battle-map
            [activeStop]="activeStop"
            [stops]="stops"
            [cameraZoom]="cameraZoom"
            [bare]="true"
            [showLegend]="true"
            [showOverlayControls]="true"
            (selectStop)="onUserSelectStop($event)"
            (cameraZoomChange)="cameraZoom = $event"
            (expandMap)="openFullscreen()"
          ></app-battle-map>
        </div>

        <!-- Interactive 9-stop RTL Scrubber -->
        <div class="bs-scrubber-card">
          <div class="bs-scrubber-head">
            <span class="bs-scrubber-meta">
              תחנה <strong>{{ activeIndex + 1 }}</strong> מתוך {{ stops.length }}
              <span class="bs-dot-sep" aria-hidden="true">·</span>
              <span class="bs-time-ltr">{{ activeStop.time }}</span>
            </span>
            <button
              type="button"
              class="bs-jump-pill"
              [class.active]="activeStop.isJeep751"
              (click)="jumpToJeep751()"
            >
              ג'יפ 751 · כניסות 1–5
            </button>
          </div>

          <div class="bs-track-wrap" role="tablist" aria-label="תחנות בציר הזמן">
            <div class="bs-track-rail" aria-hidden="true">
              <div class="bs-track-fill" [style.width.%]="progressPercent"></div>
            </div>

            <button
              type="button"
              role="tab"
              class="bs-node"
              *ngFor="let s of stops; let idx = index"
              [class.active]="idx === activeIndex"
              [class.passed]="idx < activeIndex"
              [class.jeep]="s.isJeep751"
              [attr.aria-selected]="idx === activeIndex"
              [attr.aria-label]="s.time + ' - ' + s.shortTitle"
              [title]="s.time + ' · ' + s.shortTitle"
              (click)="onUserSelectStop(s.id)"
            >
              <span class="bs-node-marker">
                <span class="bs-node-core"></span>
              </span>
              <span class="bs-node-time">{{ s.time }}</span>
              <span class="bs-node-label">{{ s.shortTitle }}</span>
            </button>
          </div>
          <div class="bs-track-endpoints" aria-hidden="true">
            <span class="bs-time-ltr">{{ stops[0]?.time }}</span>
            <span>{{ activeStop.shortTitle }}</span>
            <span class="bs-time-ltr">{{ stops[stops.length - 1]?.time }}</span>
          </div>
        </div>

        <!-- Unified Story Card (Swipe-enabled on mobile) -->
        <article
          class="bs-stage-card"
          (touchstart)="onTouchStart($event)"
          (touchend)="onTouchEnd($event)"
        >
          <div class="bs-card-meta">
            <span class="bs-card-time">{{ activeStop.time }}</span>
            <span class="bs-card-badge" *ngIf="activeStop.badge">{{ activeStop.badge }}</span>
            <span class="bs-swipe-hint">החלקה לצדדים למעבר בין תחנות</span>
          </div>

          <h4 class="bs-card-title">{{ activeStop.title }}</h4>
          <p class="bs-card-summary">{{ activeStop.summary }}</p>
          <blockquote class="bs-card-quote" *ngIf="activeStop.quote">{{ activeStop.quote }}</blockquote>

          <!-- Ergonomic Bottom Transport Dock (Fitts's Law >= 48px) -->
          <div class="bs-transport-dock">
            <button
              type="button"
              class="bs-btn bs-btn-secondary"
              (click)="prevStop()"
              [disabled]="activeIndex === 0"
            >
              <i class="fas fa-chevron-right" aria-hidden="true"></i>
              <span>הקודם</span>
            </button>

            <button
              type="button"
              class="bs-btn bs-btn-play"
              [class.playing]="isPlaying"
              (click)="togglePlay()"
              [attr.aria-pressed]="isPlaying"
            >
              <span class="bs-play-progress" *ngIf="isPlaying" [class.running]="playAnimToggle" aria-hidden="true"></span>
              <i class="fas" [ngClass]="isPlaying ? 'fa-pause' : 'fa-play'" aria-hidden="true"></i>
              <span>{{ isPlaying ? "השהה ניגון" : "ניגון אוטומטי" }}</span>
            </button>

            <button
              type="button"
              class="bs-btn bs-btn-primary"
              (click)="nextOrRestart()"
            >
              <span>{{ isLastStop ? "התחל מחדש" : "הבא" }}</span>
              <i class="fas" [ngClass]="isLastStop ? 'fa-redo' : 'fa-chevron-left'" aria-hidden="true"></i>
            </button>
          </div>
        </article>
      </div>

      <!-- MODEL 2: NYT / Pudding Scrollytelling (Pinned Map + Scrolling Story Stream) -->
      <div class="bs-scrolly" *ngIf="mode === 'scrolly' && activeStop">
        <!-- Right column (RTL): Narrative story stream -->
        <div class="bs-scrolly-stream">
          <p class="bs-scrolly-intro">
            גללו לאורך התחנות — המפה הנעוצה מתמקדת אוטומטית בכל שלב בקרב. ניתן גם ללחוץ ישירות על כל כרטיסייה.
          </p>

          <article
            #scrollyCard
            class="bs-scrolly-card"
            *ngFor="let s of stops; let idx = index"
            [attr.data-stop-id]="s.id"
            [class.active]="s.id === activeStopId"
            [class.jeep]="s.isJeep751"
            tabindex="0"
            (click)="selectScrollyCard(s.id)"
            (keydown.enter)="selectScrollyCard(s.id)"
          >
            <div class="bs-scrolly-rail-dot" aria-hidden="true"></div>
            <div class="bs-card-meta">
              <span class="bs-card-step bs-time-ltr">{{ idx + 1 }}/{{ stops.length }}</span>
              <span class="bs-card-time">{{ s.time }}</span>
              <span class="bs-card-badge" *ngIf="s.badge">{{ s.badge }}</span>
            </div>
            <h4 class="bs-scrolly-title">{{ s.title }}</h4>
            <p class="bs-scrolly-summary">{{ s.summary }}</p>
            <blockquote class="bs-card-quote" *ngIf="s.quote">{{ s.quote }}</blockquote>
          </article>
        </div>

        <!-- Left column (RTL) / Sticky top (Mobile): Pinned tactical map -->
        <div class="bs-scrolly-map-col">
          <div class="bs-scrolly-map-shell">
            <div class="bs-mobile-sticky-strip">
              <span class="bs-sticky-status">
                תחנה {{ activeIndex + 1 }} מתוך {{ stops.length }} · {{ activeStop.shortTitle }}
              </span>
              <div class="bs-seg-bar bs-seg-bar-thin" aria-hidden="true">
                <span
                  class="bs-seg"
                  *ngFor="let s of stops; let idx = index"
                  [class.active]="idx === activeIndex"
                  [class.passed]="idx < activeIndex"
                  [class.jeep]="s.isJeep751"
                ></span>
              </div>
            </div>

            <app-battle-map
              [activeStop]="activeStop"
              [stops]="stops"
              [cameraZoom]="cameraZoom"
              [bare]="true"
              [showLegend]="true"
              [showOverlayControls]="true"
              (selectStop)="onUserSelectStop($event)"
              (cameraZoomChange)="cameraZoom = $event"
              (expandMap)="openFullscreen()"
            ></app-battle-map>

            <div class="bs-scrolly-desktop-footer">
              <div class="bs-seg-bar" role="group" aria-label="מעבר מהיר בין תחנות">
                <button
                  type="button"
                  class="bs-seg-btn"
                  *ngFor="let s of stops; let idx = index"
                  [class.active]="idx === activeIndex"
                  [class.passed]="idx < activeIndex"
                  [class.jeep]="s.isJeep751"
                  [attr.aria-label]="s.time + ' - ' + s.shortTitle"
                  [title]="s.time + ' · ' + s.shortTitle"
                  (click)="scrollToScrollyCard(s.id)"
                ></button>
              </div>
              <p class="bs-scrolly-active-caption">{{ activeStop.mapCaption }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- MODEL 3: Museum Kiosk / Knight Lab StoryMapJS Focus Frame -->
      <div class="bs-storymap" *ngIf="mode === 'storymap' && activeStop">
        <!-- Right panel (RTL): Focused single card + anchored bottom footer -->
        <aside
          class="bs-sm-panel"
          (touchstart)="onTouchStart($event)"
          (touchend)="onTouchEnd($event)"
        >
          <div class="bs-sm-top">
            <div class="bs-sm-progress-row">
              <span class="bs-scrubber-meta bs-nowrap">
                תחנה <strong>{{ activeIndex + 1 }}</strong> מתוך {{ stops.length }}
                <span class="bs-dot-sep" aria-hidden="true">·</span>
                <span class="bs-time-ltr">{{ activeStop.time }}</span>
              </span>
              <button
                type="button"
                class="bs-sm-index-btn"
                (click)="indexDrawerOpen = !indexDrawerOpen"
                [attr.aria-expanded]="indexDrawerOpen"
              >
                <i class="fas fa-list" aria-hidden="true"></i>
                <span>כל התחנות ({{ stops.length }})</span>
                <i class="fas" [ngClass]="indexDrawerOpen ? 'fa-chevron-up' : 'fa-chevron-down'" aria-hidden="true"></i>
              </button>
            </div>

            <div class="bs-seg-bar" role="group" aria-label="התקדמות בסיפור הקרב">
              <button
                type="button"
                class="bs-seg-btn"
                *ngFor="let s of stops; let idx = index"
                [class.active]="idx === activeIndex"
                [class.passed]="idx < activeIndex"
                [class.jeep]="s.isJeep751"
                [attr.aria-label]="s.time + ' - ' + s.shortTitle"
                [title]="s.time + ' · ' + s.shortTitle"
                (click)="onUserSelectStop(s.id)"
              ></button>
            </div>
          </div>

          <!-- In-panel overlay drawer list of all 9 stops -->
          <div class="bs-sm-drawer" *ngIf="indexDrawerOpen" role="menu" aria-label="רשימת תחנות הקרב">
            <button
              type="button"
              role="menuitem"
              class="bs-sm-drawer-item"
              *ngFor="let s of stops; let idx = index"
              [class.active]="idx === activeIndex"
              [class.jeep]="s.isJeep751"
              (click)="selectFromDrawer(s.id)"
            >
              <span class="bs-drawer-idx">{{ idx + 1 }}</span>
              <span class="bs-drawer-info">
                <span class="bs-drawer-time">{{ s.time }}</span>
                <span class="bs-drawer-title">{{ s.shortTitle }}</span>
              </span>
              <span class="bs-drawer-badge" *ngIf="s.badge">{{ s.badge }}</span>
            </button>
          </div>

          <div class="bs-sm-body" *ngIf="!indexDrawerOpen">
            <div class="bs-card-meta">
              <span class="bs-card-time">{{ activeStop.time }}</span>
              <span class="bs-card-badge" *ngIf="activeStop.badge">{{ activeStop.badge }}</span>
            </div>
            <h4 class="bs-sm-title">{{ activeStop.title }}</h4>
            <p class="bs-sm-summary">{{ activeStop.summary }}</p>
            <blockquote class="bs-card-quote" *ngIf="activeStop.quote">{{ activeStop.quote }}</blockquote>
          </div>

          <!-- Anchored bottom thumb-zone buttons with next-step preview -->
          <div class="bs-sm-footer">
            <button
              type="button"
              class="bs-btn bs-btn-secondary bs-sm-prev"
              (click)="prevStop()"
              [disabled]="activeIndex === 0"
              aria-label="לתחנה הקודמת"
            >
              <i class="fas fa-chevron-right" aria-hidden="true"></i>
              <span>הקודם</span>
            </button>

            <button
              type="button"
              class="bs-btn bs-btn-primary bs-sm-next"
              (click)="nextOrRestart()"
            >
              <span class="bs-sm-next-text">
                <span class="bs-sm-next-kicker">{{ isLastStop ? "סיום הסיור" : "התחנה הבאה" }}</span>
                <span class="bs-sm-next-label">{{ isLastStop ? "חזרה לתחנה 1" : nextStopItem?.shortTitle }}</span>
              </span>
              <i class="fas" [ngClass]="isLastStop ? 'fa-redo' : 'fa-chevron-left'" aria-hidden="true"></i>
            </button>
          </div>
        </aside>

        <!-- Left map stage (RTL) with subtle edge chevrons -->
        <div class="bs-sm-map-stage">
          <app-battle-map
            [activeStop]="activeStop"
            [stops]="stops"
            [cameraZoom]="cameraZoom"
            [bare]="true"
            [showLegend]="true"
            [showOverlayControls]="true"
            (selectStop)="onUserSelectStop($event)"
            (cameraZoomChange)="cameraZoom = $event"
            (expandMap)="openFullscreen()"
          ></app-battle-map>

          <button
            type="button"
            class="bs-edge-nav bs-edge-prev"
            (click)="prevStop()"
            [disabled]="activeIndex === 0"
            aria-label="תחנה קודמת"
          >
            <i class="fas fa-chevron-right" aria-hidden="true"></i>
          </button>
          <button
            type="button"
            class="bs-edge-nav bs-edge-next"
            (click)="nextStop()"
            [disabled]="isLastStop"
            aria-label="תחנה הבאה"
          >
            <i class="fas fa-chevron-left" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      <!-- Shared Fullscreen Map Lightbox Modal -->
      <div
        class="bs-fullscreen"
        *ngIf="isFullscreen && activeStop"
        role="dialog"
        aria-modal="true"
        aria-label="תצוגת מפת הקרב במסך מלא"
        (click)="closeFullscreen()"
      >
        <div class="bs-fs-shell" (click)="$event.stopPropagation()">
          <header class="bs-fs-header">
            <div class="bs-fs-title-wrap">
              <span class="bs-card-time">{{ activeStop.time }}</span>
              <span class="bs-fs-title">{{ activeStop.title }}</span>
            </div>
            <div class="bs-fs-actions">
              <button
                type="button"
                class="bs-fs-btn"
                (click)="cameraZoom = !cameraZoom"
                [attr.aria-pressed]="cameraZoom"
              >
                <i class="fas" [ngClass]="cameraZoom ? 'fa-compress-alt' : 'fa-crosshairs'" aria-hidden="true"></i>
                <span>{{ cameraZoom ? "מבט כולל" : "מיקוד" }}</span>
              </button>
              <button
                type="button"
                class="bs-fs-btn bs-fs-close"
                (click)="closeFullscreen()"
                aria-label="סגור מסך מלא"
              >
                <i class="fas fa-times" aria-hidden="true"></i>
                <span>סגור</span>
              </button>
            </div>
          </header>

          <div class="bs-fs-map-area">
            <app-battle-map
              [activeStop]="activeStop"
              [stops]="stops"
              [cameraZoom]="cameraZoom"
              [bare]="true"
              [fitViewport]="true"
              [showLegend]="true"
              [showOverlayControls]="false"
              (selectStop)="onUserSelectStop($event)"
            ></app-battle-map>
          </div>

          <footer class="bs-fs-footer">
            <button
              type="button"
              class="bs-btn bs-btn-secondary"
              (click)="prevStop()"
              [disabled]="activeIndex === 0"
            >
              <i class="fas fa-chevron-right" aria-hidden="true"></i>
              <span>הקודם</span>
            </button>
            <div class="bs-fs-counter">
              <span class="bs-fs-step bs-nowrap">תחנה <strong>{{ activeIndex + 1 }}</strong> מתוך {{ stops.length }}</span>
              <span class="bs-fs-caption">{{ activeStop.mapCaption }}</span>
            </div>
            <button
              type="button"
              class="bs-btn bs-btn-primary"
              (click)="nextOrRestart()"
            >
              <span>{{ isLastStop ? "התחל מחדש" : "הבא" }}</span>
              <i class="fas" [ngClass]="isLastStop ? 'fa-redo' : 'fa-chevron-left'" aria-hidden="true"></i>
            </button>
          </footer>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .bs-root {
        display: flex;
        flex-direction: column;
        gap: 20px;
        text-align: right;
      }

      /* 3-Option UX Model Switcher */
      .bs-mode-bar {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
        padding: 6px;
        background: #120e0b;
        border: 1px solid rgba(224, 214, 200, 0.14);
        border-radius: 10px;
      }

      .bs-mode-tab {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 3px;
        text-align: right;
        padding: 11px 14px;
        min-height: 54px;
        border-radius: 7px;
        border: 1px solid transparent;
        background: transparent;
        color: #c7b8a7;
        cursor: pointer;
        transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
      }

      .bs-mode-tab:hover {
        background: rgba(224, 214, 200, 0.04);
        color: #f3eadc;
      }

      .bs-mode-tab.active {
        background: #211912;
        border-color: rgba(226, 167, 83, 0.52);
        color: #f3eadc;
        box-shadow: inset 0 1px 0 rgba(245, 201, 122, 0.12);
      }

      .bs-mode-top {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.92rem;
        font-weight: 700;
      }

      .bs-mode-tab.active .bs-mode-top i {
        color: #e2a753;
      }

      .bs-mode-sub {
        font-size: 0.78rem;
        color: #9e8f80;
        line-height: 1.35;
      }

      .bs-mode-tab.active .bs-mode-sub {
        color: #d2c6b6;
      }

      /* Shared Typography & Meta */
      .bs-card-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
        margin-bottom: 10px;
      }

      .bs-card-step {
        font-size: 0.78rem;
        font-weight: 700;
        color: #a69888;
        font-variant-numeric: tabular-nums;
      }

      .bs-card-time {
        font-size: 0.86rem;
        font-weight: 700;
        color: #e2a753;
        direction: ltr;
        unicode-bidi: isolate;
        font-variant-numeric: tabular-nums;
      }

      .bs-time-ltr {
        direction: ltr;
        unicode-bidi: isolate;
        font-variant-numeric: tabular-nums;
      }

      .bs-nowrap {
        white-space: nowrap;
      }

      .bs-track-endpoints {
        display: none;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-top: 4px;
        font-size: 0.72rem;
        color: #9e8f80;
        font-variant-numeric: tabular-nums;
      }

      .bs-track-endpoints span:nth-child(2) {
        color: #f0be74;
        font-weight: 700;
      }

      .bs-card-badge {
        font-size: 0.74rem;
        font-weight: 700;
        color: #e2a753;
        border: 1px solid rgba(226, 167, 83, 0.45);
        background: rgba(226, 167, 83, 0.08);
        padding: 1px 9px;
        border-radius: 999px;
      }

      .bs-dot-sep {
        margin: 0 6px;
        opacity: 0.45;
      }

      .bs-card-quote {
        margin: 14px 0 0;
        padding-right: 14px;
        border-right: 2px solid #e2a753;
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.08rem;
        line-height: 1.6;
        color: #e8cea2;
      }

      /* Shared Fitts's Law Buttons */
      .bs-btn {
        position: relative;
        overflow: hidden;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        min-height: 48px;
        padding: 0 22px;
        border-radius: 8px;
        font-size: 0.96rem;
        font-weight: 700;
        cursor: pointer;
        transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease, transform 0.12s ease;
      }

      .bs-btn:active:not(:disabled) {
        transform: scale(0.985);
      }

      .bs-btn:disabled {
        opacity: 0.34;
        cursor: not-allowed;
      }

      .bs-btn-secondary {
        background: #1a1410;
        border: 1px solid rgba(224, 214, 200, 0.22);
        color: #e0d6c8;
      }

      .bs-btn-secondary:hover:not(:disabled) {
        border-color: #e2a753;
        color: #f3eadc;
      }

      .bs-btn-primary {
        background: #e2a753;
        border: 1px solid #e2a753;
        color: #0e0b09;
      }

      .bs-btn-primary:hover:not(:disabled) {
        background: #f0be74;
        border-color: #f0be74;
      }

      .bs-btn-play {
        background: #16110d;
        border: 1px solid rgba(226, 167, 83, 0.38);
        color: #e8cea2;
        min-width: 170px;
      }

      .bs-btn-play:hover {
        border-color: #e2a753;
        background: #211912;
      }

      .bs-btn-play.playing {
        border-color: #e2a753;
        color: #f5e6c8;
      }

      .bs-play-progress {
        position: absolute;
        inset: auto 0 0 0;
        height: 3px;
        background: rgba(226, 167, 83, 0.85);
        transform-origin: right center;
        transform: scaleX(0);
      }

      .bs-play-progress.running {
        animation: bsPlayFill 6.5s linear forwards;
      }

      .bs-play-progress:not(.running) {
        animation: bsPlayFillAlt 6.5s linear forwards;
      }

      @keyframes bsPlayFill {
        from {
          transform: scaleX(0);
        }
        to {
          transform: scaleX(1);
        }
      }

      @keyframes bsPlayFillAlt {
        from {
          transform: scaleX(0);
        }
        to {
          transform: scaleX(1);
        }
      }

      /* =====================================================
         MODEL 1: Full-Width Stage + Interactive Scrubber
         ===================================================== */
      .bs-stage {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .bs-stage-map-frame {
        background: #100c0a;
        border: 1px solid rgba(224, 214, 200, 0.16);
        border-radius: 10px;
        overflow: hidden;
        padding-bottom: 10px;
      }

      .bs-scrubber-card {
        background: #120e0b;
        border: 1px solid rgba(224, 214, 200, 0.12);
        border-radius: 10px;
        padding: 14px 18px 16px;
      }

      .bs-scrubber-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 14px;
      }

      .bs-scrubber-meta {
        font-size: 0.86rem;
        color: #b7a796;
        font-variant-numeric: tabular-nums;
      }

      .bs-scrubber-meta strong {
        color: #f3eadc;
      }

      .bs-jump-pill {
        padding: 5px 12px;
        min-height: 32px;
        border-radius: 999px;
        border: 1px solid rgba(226, 167, 83, 0.42);
        background: rgba(226, 167, 83, 0.08);
        color: #e8cea2;
        font-size: 0.78rem;
        font-weight: 700;
        cursor: pointer;
        transition: background-color 0.2s ease, color 0.2s ease;
      }

      .bs-jump-pill:hover,
      .bs-jump-pill.active {
        background: #e2a753;
        color: #0e0b09;
      }

      .bs-track-wrap {
        position: relative;
        display: grid;
        grid-template-columns: repeat(9, minmax(0, 1fr));
        gap: 4px;
        padding-top: 6px;
      }

      .bs-track-rail {
        position: absolute;
        top: 19px;
        right: 5.5%;
        left: 5.5%;
        height: 2px;
        background: rgba(224, 214, 200, 0.16);
        pointer-events: none;
      }

      .bs-track-fill {
        height: 100%;
        background: #e2a753;
        transition: width 0.35s ease;
      }

      .bs-node {
        position: relative;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        min-height: 48px;
        padding: 0 2px;
        background: transparent;
        border: none;
        cursor: pointer;
        color: #9e8f80;
        text-align: center;
      }

      .bs-node-marker {
        width: 28px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 999px;
        background: #120e0b;
      }

      .bs-node-core {
        width: 11px;
        height: 11px;
        border-radius: 50%;
        background: #4e4338;
        border: 2px solid #756758;
        transition: transform 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
      }

      .bs-node.jeep .bs-node-core {
        border-radius: 2px;
        transform: rotate(45deg);
        border-color: #e2a753;
        background: #2c2116;
      }

      .bs-node.passed .bs-node-core {
        background: rgba(226, 167, 83, 0.55);
        border-color: #e2a753;
      }

      .bs-node.active .bs-node-core {
        width: 15px;
        height: 15px;
        background: #e2a753;
        border-color: #fff3da;
        box-shadow: 0 0 0 4px rgba(226, 167, 83, 0.22);
      }

      .bs-node.jeep.active .bs-node-core {
        transform: rotate(45deg) scale(1.06);
      }

      .bs-node-time {
        font-size: 0.74rem;
        font-weight: 700;
        direction: ltr;
        unicode-bidi: isolate;
        font-variant-numeric: tabular-nums;
      }

      .bs-node-label {
        font-size: 0.72rem;
        line-height: 1.25;
        color: #8f8173;
        max-width: 100%;
      }

      .bs-node.active .bs-node-time,
      .bs-node.active .bs-node-label {
        color: #f0be74;
        font-weight: 700;
      }

      .bs-node:hover .bs-node-time {
        color: #f3eadc;
      }

      .bs-stage-card {
        background: #14100d;
        border: 1px solid rgba(224, 214, 200, 0.14);
        border-right: 3px solid #e2a753;
        border-radius: 10px;
        padding: 24px 28px 22px;
      }

      .bs-swipe-hint {
        display: none;
        margin-right: auto;
        font-size: 0.73rem;
        color: #8f8173;
      }

      .bs-card-title {
        margin: 0 0 10px;
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: clamp(1.32rem, 2.3vw, 1.65rem);
        font-weight: 700;
        color: #f3eadc;
        line-height: 1.28;
      }

      .bs-card-summary {
        margin: 0;
        font-size: 1.03rem;
        line-height: 1.82;
        color: #d8cbba;
        max-width: 78ch;
      }

      .bs-transport-dock {
        margin-top: 22px;
        padding-top: 18px;
        border-top: 1px solid rgba(224, 214, 200, 0.1);
        display: grid;
        grid-template-columns: minmax(120px, 1fr) auto minmax(120px, 1fr);
        align-items: center;
        gap: 12px;
      }

      .bs-transport-dock .bs-btn-secondary {
        justify-self: start;
      }

      .bs-transport-dock .bs-btn-primary {
        justify-self: end;
      }

      /* =====================================================
         MODEL 2: NYT / Pudding Scrollytelling
         ===================================================== */
      .bs-scrolly {
        display: grid;
        grid-template-columns: minmax(0, 0.38fr) minmax(0, 0.62fr);
        gap: 28px;
        align-items: start;
      }

      .bs-scrolly-stream {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 20px;
        padding-right: 18px;
      }

      .bs-scrolly-stream::before {
        content: "";
        position: absolute;
        top: 52px;
        bottom: 28px;
        right: 5px;
        width: 2px;
        background: rgba(224, 214, 200, 0.12);
      }

      .bs-scrolly-intro {
        margin: 0;
        font-size: 0.88rem;
        color: #a69888;
        line-height: 1.55;
      }

      .bs-scrolly-card {
        position: relative;
        padding: 20px 20px 22px;
        border-radius: 8px;
        border: 1px solid rgba(224, 214, 200, 0.1);
        border-right: 3px solid transparent;
        background: #120e0b;
        opacity: 0.58;
        cursor: pointer;
        transition: opacity 0.25s ease, background-color 0.25s ease, border-color 0.25s ease;
      }

      .bs-scrolly-card:hover {
        opacity: 0.86;
      }

      .bs-scrolly-card.active {
        opacity: 1;
        background: #19130f;
        border-color: rgba(226, 167, 83, 0.28);
        border-right-color: #e2a753;
      }

      .bs-scrolly-rail-dot {
        position: absolute;
        top: 24px;
        right: -20px;
        width: 11px;
        height: 11px;
        border-radius: 50%;
        background: #3d342b;
        border: 2px solid #6b5e50;
      }

      .bs-scrolly-card.jeep .bs-scrolly-rail-dot {
        border-radius: 2px;
        transform: rotate(45deg);
        border-color: #e2a753;
      }

      .bs-scrolly-card.active .bs-scrolly-rail-dot {
        background: #e2a753;
        border-color: #fff3da;
        box-shadow: 0 0 0 4px rgba(226, 167, 83, 0.22);
      }

      .bs-scrolly-title {
        margin: 0 0 8px;
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.18rem;
        font-weight: 700;
        color: #f3eadc;
        line-height: 1.32;
      }

      .bs-scrolly-summary {
        margin: 0;
        font-size: 0.96rem;
        line-height: 1.78;
        color: #d7ccbe;
      }

      .bs-scrolly-map-col {
        position: sticky;
        top: 76px;
      }

      .bs-scrolly-map-shell {
        background: #100c0a;
        border: 1px solid rgba(224, 214, 200, 0.16);
        border-radius: 10px;
        overflow: hidden;
      }

      .bs-mobile-sticky-strip {
        display: none;
      }

      .bs-scrolly-desktop-footer {
        padding: 12px 16px 14px;
        border-top: 1px solid rgba(224, 214, 200, 0.08);
        background: #120e0b;
      }

      .bs-scrolly-active-caption {
        margin: 10px 0 0;
        font-size: 0.88rem;
        color: #d2c6b6;
        line-height: 1.5;
      }

      /* Shared Segmented Progress Bar */
      .bs-seg-bar {
        display: grid;
        grid-template-columns: repeat(9, minmax(0, 1fr));
        gap: 5px;
      }

      .bs-seg-bar-thin {
        gap: 3px;
      }

      .bs-seg {
        height: 4px;
        border-radius: 999px;
        background: rgba(224, 214, 200, 0.16);
      }

      .bs-seg.passed {
        background: rgba(226, 167, 83, 0.5);
      }

      .bs-seg.jeep {
        background: rgba(226, 167, 83, 0.3);
      }

      .bs-seg.active {
        background: #e2a753;
      }

      .bs-seg-btn {
        height: 8px;
        padding: 0;
        border: none;
        border-radius: 999px;
        background: rgba(224, 214, 200, 0.16);
        cursor: pointer;
        transition: background-color 0.2s ease, transform 0.15s ease;
      }

      .bs-seg-btn.jeep {
        background: rgba(226, 167, 83, 0.28);
      }

      .bs-seg-btn.passed {
        background: rgba(226, 167, 83, 0.56);
      }

      .bs-seg-btn.active {
        background: #e2a753;
        transform: scaleY(1.25);
      }

      /* =====================================================
         MODEL 3: Museum Kiosk / StoryMapJS Focus Frame
         ===================================================== */
      .bs-storymap {
        display: grid;
        grid-template-columns: minmax(320px, 0.36fr) minmax(0, 0.64fr);
        min-height: 540px;
        background: #120e0b;
        border: 1px solid rgba(224, 214, 200, 0.16);
        border-radius: 10px;
        overflow: hidden;
      }

      .bs-sm-panel {
        display: flex;
        flex-direction: column;
        border-left: 1px solid rgba(224, 214, 200, 0.12);
        background: #14100d;
      }

      .bs-sm-top {
        padding: 16px 20px 14px;
        border-bottom: 1px solid rgba(224, 214, 200, 0.1);
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .bs-sm-progress-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .bs-sm-index-btn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        min-height: 36px;
        padding: 0 12px;
        border-radius: 6px;
        border: 1px solid rgba(224, 214, 200, 0.18);
        background: #1b1511;
        color: #e8cea2;
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
      }

      .bs-sm-index-btn:hover {
        border-color: #e2a753;
      }

      .bs-sm-drawer {
        flex: 1 1 auto;
        overflow-y: auto;
        padding: 10px 14px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-height: 380px;
      }

      .bs-sm-drawer-item {
        display: flex;
        align-items: center;
        gap: 10px;
        text-align: right;
        padding: 10px 12px;
        min-height: 46px;
        border-radius: 6px;
        border: 1px solid rgba(224, 214, 200, 0.08);
        background: #18130f;
        color: #d2c6b6;
        cursor: pointer;
      }

      .bs-sm-drawer-item.active {
        border-color: #e2a753;
        background: #241b14;
        color: #f3eadc;
      }

      .bs-drawer-idx {
        width: 24px;
        height: 24px;
        flex: 0 0 24px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        font-size: 0.75rem;
        font-weight: 700;
        background: rgba(224, 214, 200, 0.1);
        color: #e8cea2;
      }

      .bs-sm-drawer-item.active .bs-drawer-idx {
        background: #e2a753;
        color: #0e0b09;
      }

      .bs-drawer-info {
        display: flex;
        flex-direction: column;
        min-width: 0;
        flex: 1 1 auto;
      }

      .bs-drawer-time {
        font-size: 0.73rem;
        color: #e2a753;
        direction: ltr;
        unicode-bidi: isolate;
        text-align: right;
      }

      .bs-drawer-title {
        font-size: 0.88rem;
        font-weight: 600;
      }

      .bs-drawer-badge {
        font-size: 0.7rem;
        color: #e2a753;
        border: 1px solid rgba(226, 167, 83, 0.4);
        border-radius: 999px;
        padding: 1px 7px;
        white-space: nowrap;
      }

      .bs-sm-body {
        padding: 24px 22px;
        flex: 1 1 auto;
      }

      .bs-sm-title {
        margin: 0 0 12px;
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.38rem;
        font-weight: 700;
        color: #f3eadc;
        line-height: 1.3;
      }

      .bs-sm-summary {
        margin: 0;
        font-size: 0.99rem;
        line-height: 1.8;
        color: #d7ccbe;
      }

      .bs-sm-footer {
        margin-top: auto;
        padding: 14px 16px;
        border-top: 1px solid rgba(224, 214, 200, 0.1);
        background: #100c09;
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 10px;
      }

      .bs-sm-prev {
        min-height: 52px;
        padding: 0 16px;
      }

      .bs-sm-next {
        min-height: 52px;
        padding: 6px 16px;
        justify-content: space-between;
        text-align: right;
      }

      .bs-sm-next-text {
        display: flex;
        flex-direction: column;
        line-height: 1.2;
      }

      .bs-sm-next-kicker {
        font-size: 0.7rem;
        font-weight: 600;
        opacity: 0.8;
      }

      .bs-sm-next-label {
        font-size: 0.92rem;
        font-weight: 800;
      }

      .bs-sm-map-stage {
        position: relative;
        display: flex;
        flex-direction: column;
        justify-content: center;
        background: #0e0b09;
        padding: 8px 0 12px;
      }

      .bs-edge-nav {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        z-index: 5;
        width: 48px;
        height: 48px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: rgba(14, 11, 9, 0.82);
        border: 1px solid rgba(224, 214, 200, 0.28);
        color: #f3eadc;
        font-size: 1rem;
        cursor: pointer;
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        transition: border-color 0.2s ease, background-color 0.2s ease, opacity 0.2s ease;
      }

      .bs-edge-nav:hover:not(:disabled) {
        border-color: #e2a753;
        background: rgba(36, 27, 20, 0.94);
        color: #f0be74;
      }

      .bs-edge-nav:disabled {
        opacity: 0.2;
        cursor: not-allowed;
      }

      .bs-edge-prev {
        right: 14px;
      }

      .bs-edge-next {
        left: 14px;
      }

      /* =====================================================
         Shared Fullscreen Map Lightbox Modal
         ===================================================== */
      .bs-fullscreen {
        position: fixed;
        inset: 0;
        z-index: 2300;
        background: rgba(8, 6, 5, 0.94);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        backdrop-filter: blur(6px);
      }

      .bs-fs-shell {
        width: 100%;
        max-width: 1280px;
        max-height: 94vh;
        display: flex;
        flex-direction: column;
        background: #100c0a;
        border: 1px solid rgba(226, 167, 83, 0.28);
        border-radius: 12px;
        overflow: hidden;
      }

      .bs-fs-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 12px 18px;
        border-bottom: 1px solid rgba(224, 214, 200, 0.12);
        background: #0d0a08;
      }

      .bs-fs-title-wrap {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 10px;
      }

      .bs-fs-title {
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.15rem;
        font-weight: 700;
        color: #f3eadc;
      }

      .bs-fs-actions {
        display: flex;
        gap: 8px;
      }

      .bs-fs-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 40px;
        padding: 0 14px;
        border-radius: 8px;
        border: 1px solid rgba(224, 214, 200, 0.22);
        background: #18130f;
        color: #e8cea2;
        font-size: 0.85rem;
        font-weight: 600;
        cursor: pointer;
      }

      .bs-fs-close {
        border-color: rgba(226, 167, 83, 0.44);
      }

      .bs-fs-map-area {
        flex: 1 1 auto;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 8px 12px;
        background: #0f0c09;
      }

      .bs-fs-map-area app-battle-map {
        display: block;
        width: 100%;
      }

      .bs-fs-footer {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        align-items: center;
        gap: 14px;
        padding: 12px 18px;
        border-top: 1px solid rgba(224, 214, 200, 0.12);
        background: #0d0a08;
      }

      .bs-fs-counter {
        text-align: center;
        font-size: 0.86rem;
        color: #b7a796;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .bs-fs-counter strong {
        color: #f3eadc;
      }

      .bs-fs-caption {
        font-size: 0.82rem;
        color: #d2c6b6;
      }

      /* =====================================================
         Responsive Breakpoints (Mobile <= 960px)
         ===================================================== */
      @media (max-width: 960px) {
        .bs-mode-bar {
          grid-template-columns: 1fr;
          gap: 6px;
        }
        .bs-mode-tab {
          min-height: 48px;
          padding: 9px 12px;
        }

        /* Model 1 Mobile */
        .bs-scrubber-card {
          padding: 12px 10px;
        }
        .bs-track-rail {
          top: 28px;
        }
        .bs-node {
          min-height: 44px;
          justify-content: center;
        }
        .bs-node-label,
        .bs-node-time {
          display: none;
        }
        .bs-track-endpoints {
          display: flex;
        }
        .bs-swipe-hint {
          display: inline;
        }
        .bs-stage-card {
          padding: 18px 16px;
        }
        .bs-transport-dock {
          grid-template-columns: 1fr 1fr;
        }
        .bs-transport-dock .bs-btn-play {
          grid-column: 1 / -1;
          order: 3;
          width: 100%;
          min-height: 46px;
        }
        .bs-transport-dock .bs-btn-secondary,
        .bs-transport-dock .bs-btn-primary {
          justify-self: stretch;
          min-height: 50px;
        }

        /* Model 2 Mobile — Sticky top map below 56px navbar */
        .bs-scrolly {
          grid-template-columns: 1fr;
          gap: 16px;
        }
        .bs-scrolly-map-col {
          order: -1;
          position: sticky;
          top: 56px;
          z-index: 120;
        }
        .bs-scrolly-map-shell {
          box-shadow: 0 12px 26px rgba(0, 0, 0, 0.55);
          border-radius: 8px;
        }
        .bs-mobile-sticky-strip {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 8px 12px;
          background: #0d0a08;
          border-bottom: 1px solid rgba(224, 214, 200, 0.1);
        }
        .bs-sticky-status {
          font-size: 0.78rem;
          font-weight: 700;
          color: #e8cea2;
        }
        .bs-scrolly-desktop-footer {
          display: none;
        }
        .bs-scrolly-stream {
          padding-right: 16px;
          gap: 16px;
        }
        .bs-scrolly-card {
          opacity: 0.78;
          padding: 16px;
        }

        /* Model 3 Mobile — Map + Bottom-Sheet Console */
        .bs-storymap {
          grid-template-columns: 1fr;
          min-height: 0;
        }
        .bs-sm-map-stage {
          order: -1;
          padding: 0 0 8px;
        }
        .bs-edge-nav {
          display: none;
        }
        .bs-sm-panel {
          border-left: none;
          border-top: 1px solid rgba(224, 214, 200, 0.12);
        }
        .bs-sm-top {
          padding: 12px 14px;
        }
        .bs-sm-body {
          padding: 18px 16px;
        }
        .bs-sm-footer {
          padding: 12px;
        }
        .bs-sm-prev,
        .bs-sm-next {
          min-height: 52px;
        }

        /* Fullscreen Modal Mobile */
        .bs-fullscreen {
          padding: 8px;
        }
        .bs-fs-shell {
          max-height: 96vh;
        }
        .bs-fs-caption {
          display: none;
        }
        .bs-fs-footer {
          padding: 10px 12px;
          gap: 8px;
        }
        .bs-fs-footer .bs-btn {
          min-height: 46px;
          padding: 0 14px;
        }
      }
    `,
  ],
})
export class BattleSimulatorComponent implements OnChanges, OnDestroy {
  @Input() stops: BattleTimelineStop[] = [];
  @ViewChildren("scrollyCard") scrollyCards?: QueryList<ElementRef<HTMLElement>>;

  readonly modeOptions: SimModeOption[] = [
    {
      id: "stage",
      title: "אפשרות 1 · במה ונגן ציר זמן",
      subtitle: "מפה רחבה 100%, ניגון אוטומטי וכפתורים בתחתית",
      icon: "fa-play",
    },
    {
      id: "scrolly",
      title: "אפשרות 2 · גלילה סיפורית (NYT)",
      subtitle: "מפה נעוצה המתמקדת אוטומטית עם גלילת הטקסט",
      icon: "fa-stream",
    },
    {
      id: "storymap",
      title: "אפשרות 3 · כרטיסיות מוזיאון (StoryMap)",
      subtitle: "מסך ממוקד עם תצוגה מקדימה לתחנה הבאה",
      icon: "fa-book-open",
    },
  ];

  mode: SimMode = "stage";
  activeStopId = "";
  cameraZoom = true;
  isFullscreen = false;
  indexDrawerOpen = false;
  isPlaying = false;
  playAnimToggle = false;

  private readonly storageKey = "gadi_battle_sim_mode_v1";
  private playTimer?: ReturnType<typeof setInterval>;
  private observer?: IntersectionObserver;
  private touchStartX = 0;
  private touchStartY = 0;
  private suppressObserverUntil = 0;

  constructor(
    private el: ElementRef<HTMLElement>,
    @Inject(PLATFORM_ID) private platformId: object
  ) {
    afterNextRender(() => {
      this.initModeFromUrlOrStorage();
      if (this.mode === "scrolly") {
        setTimeout(() => this.setupObserver(), 60);
      }
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["stops"] && this.stops.length > 0 && !this.activeStopId) {
      this.activeStopId = this.stops[0].id;
    }
  }

  ngOnDestroy(): void {
    this.stopAutoplay();
    this.teardownObserver();
    if (isPlatformBrowser(this.platformId) && this.isFullscreen) {
      document.body.style.overflow = "";
    }
  }

  get activeIndex(): number {
    const idx = this.stops.findIndex((s) => s.id === this.activeStopId);
    return idx >= 0 ? idx : 0;
  }

  get activeStop(): BattleTimelineStop | undefined {
    return this.stops[this.activeIndex];
  }

  get nextStopItem(): BattleTimelineStop | undefined {
    if (this.activeIndex < this.stops.length - 1) {
      return this.stops[this.activeIndex + 1];
    }
    return undefined;
  }

  get isLastStop(): boolean {
    return this.activeIndex >= this.stops.length - 1;
  }

  get progressPercent(): number {
    if (this.stops.length <= 1) return 0;
    return (this.activeIndex / (this.stops.length - 1)) * 100;
  }

  private isValidMode(val: string | null): val is SimMode {
    return val === "stage" || val === "scrolly" || val === "storymap";
  }

  private initModeFromUrlOrStorage(): void {
    try {
      const params = new URLSearchParams(window.location.search);
      const simParam = params.get("sim");
      if (this.isValidMode(simParam)) {
        this.mode = simParam;
        localStorage.setItem(this.storageKey, simParam);
        return;
      }
      const saved = localStorage.getItem(this.storageKey);
      if (this.isValidMode(saved)) {
        this.mode = saved;
      }
    } catch {
      this.mode = "stage";
    }
  }

  setMode(newMode: SimMode): void {
    if (this.mode === newMode) return;
    this.stopAutoplay();
    this.indexDrawerOpen = false;
    this.teardownObserver();
    this.mode = newMode;

    if (isPlatformBrowser(this.platformId)) {
      try {
        localStorage.setItem(this.storageKey, newMode);
        const url = new URL(window.location.href);
        url.searchParams.set("sim", newMode);
        window.history.replaceState({}, "", url.toString());
      } catch {
        // ignore storage or history restrictions
      }
      if (newMode === "scrolly") {
        setTimeout(() => this.setupObserver(), 80);
      }
    }
  }

  onUserSelectStop(id: string): void {
    this.stopAutoplay();
    this.activeStopId = id;
    if (this.mode === "scrolly") {
      this.scrollToScrollyCard(id);
    }
  }

  selectScrollyCard(id: string): void {
    this.stopAutoplay();
    this.activeStopId = id;
    this.suppressObserverUntil = Date.now() + 500;
  }

  scrollToScrollyCard(id: string): void {
    this.activeStopId = id;
    this.suppressObserverUntil = Date.now() + 800;
    if (!isPlatformBrowser(this.platformId)) return;
    const cardRef = this.scrollyCards?.find(
      (c) => c.nativeElement.getAttribute("data-stop-id") === id
    );
    if (cardRef) {
      const topOffset = window.innerWidth <= 960 ? 330 : 120;
      const y = cardRef.nativeElement.getBoundingClientRect().top + window.scrollY - topOffset;
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
    }
  }

  selectFromDrawer(id: string): void {
    this.onUserSelectStop(id);
    this.indexDrawerOpen = false;
  }

  jumpToJeep751(): void {
    this.stopAutoplay();
    const firstJeep = this.stops.find((s) => s.isJeep751);
    if (firstJeep) {
      this.activeStopId = firstJeep.id;
    }
  }

  prevStop(): void {
    this.stopAutoplay();
    if (this.activeIndex > 0) {
      this.activeStopId = this.stops[this.activeIndex - 1].id;
    }
  }

  nextStop(): void {
    this.stopAutoplay();
    if (this.activeIndex < this.stops.length - 1) {
      this.activeStopId = this.stops[this.activeIndex + 1].id;
    }
  }

  nextOrRestart(): void {
    this.stopAutoplay();
    if (this.isLastStop) {
      this.activeStopId = this.stops[0].id;
    } else {
      this.activeStopId = this.stops[this.activeIndex + 1].id;
    }
  }

  togglePlay(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (this.isPlaying) {
      this.stopAutoplay();
      return;
    }
    if (this.isLastStop) {
      this.activeStopId = this.stops[0].id;
    }
    this.isPlaying = true;
    this.playAnimToggle = !this.playAnimToggle;
    this.playTimer = setInterval(() => {
      if (this.activeIndex < this.stops.length - 1) {
        this.activeStopId = this.stops[this.activeIndex + 1].id;
        this.playAnimToggle = !this.playAnimToggle;
      } else {
        this.stopAutoplay();
      }
    }, 6500);
  }

  private stopAutoplay(): void {
    this.isPlaying = false;
    if (this.playTimer) {
      clearInterval(this.playTimer);
      this.playTimer = undefined;
    }
  }

  openFullscreen(): void {
    this.stopAutoplay();
    this.isFullscreen = true;
    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = "hidden";
    }
  }

  closeFullscreen(): void {
    this.isFullscreen = false;
    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = "";
    }
  }

  @HostListener("window:keydown", ["$event"])
  onKeydown(event: KeyboardEvent): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (event.key === "Escape") {
      if (this.isFullscreen) {
        this.closeFullscreen();
        return;
      }
      if (this.indexDrawerOpen) {
        this.indexDrawerOpen = false;
        return;
      }
    }
    const focusInside = this.el.nativeElement.contains(document.activeElement);
    if (!this.isFullscreen && !focusInside) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      this.nextStop();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      this.prevStop();
    }
  }

  onTouchStart(event: TouchEvent): void {
    if (event.touches.length !== 1) return;
    this.touchStartX = event.touches[0].clientX;
    this.touchStartY = event.touches[0].clientY;
  }

  onTouchEnd(event: TouchEvent): void {
    if (event.changedTouches.length !== 1) return;
    const dx = event.changedTouches[0].clientX - this.touchStartX;
    const dy = event.changedTouches[0].clientY - this.touchStartY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx > 0) {
        this.nextStop();
      } else {
        this.prevStop();
      }
    }
  }

  private setupObserver(): void {
    if (!isPlatformBrowser(this.platformId) || typeof IntersectionObserver === "undefined") {
      return;
    }
    this.teardownObserver();
    const isMobile = window.innerWidth <= 960;
    this.observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < this.suppressObserverUntil) return;
        let best: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!best || entry.intersectionRatio > best.intersectionRatio) {
              best = entry;
            }
          }
        }
        if (best) {
          const id = best.target.getAttribute("data-stop-id");
          if (id && id !== this.activeStopId) {
            this.activeStopId = id;
          }
        }
      },
      {
        rootMargin: isMobile ? "-42% 0px -35% 0px" : "-32% 0px -45% 0px",
        threshold: [0.1, 0.35, 0.6],
      }
    );

    this.scrollyCards?.forEach((ref) => {
      this.observer?.observe(ref.nativeElement);
    });
  }

  private teardownObserver(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = undefined;
    }
  }
}
