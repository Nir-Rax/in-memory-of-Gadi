import {
  Component,
  HostListener,
  Inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  afterNextRender,
} from "@angular/core";
import { CommonModule, isPlatformBrowser } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Subscription } from "rxjs";
import { MEMORIAL_CONTENT } from "../memorial-content.data";
import { MemorialCandleService } from "../memorial-candle.service";
import { Candle } from "../../interfaces/candle.interface";
import { BetaBattleComponent } from "../../beta-battle/beta-battle.component";
import { MemorialVideoPlayerComponent } from "../memorial-video-player/memorial-video-player.component";
import { detectTvMode } from "../tv-mode.util";

@Component({
  selector: "app-design-combined",
  standalone: true,
  imports: [CommonModule, FormsModule, BetaBattleComponent, MemorialVideoPlayerComponent],
  template: `
    <div class="cb-root" dir="rtl">
      <!-- Shared SVG Filters & Gradients for Deep Espresso Candlelit Parchment -->
      <svg class="cb-svg-defs" width="0" height="0" aria-hidden="true">
        <defs>
          <filter id="cb-espresso-edge" x="-8%" y="-8%" width="116%" height="116%">
            <feTurbulence type="fractalNoise" baseFrequency="0.029" numOctaves="5" seed="19" result="edgeNoise" />
            <feDisplacementMap in="SourceGraphic" in2="edgeNoise" scale="12" xChannelSelector="R" yChannelSelector="G" />
          </filter>

          <filter id="cb-espresso-edge-tall" x="-6%" y="-6%" width="112%" height="112%">
            <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="5" seed="23" result="edgeNoiseTall" />
            <feDisplacementMap in="SourceGraphic" in2="edgeNoiseTall" scale="14" xChannelSelector="R" yChannelSelector="G" />
          </filter>

          <filter id="cb-espresso-grain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="5" seed="14" result="noise" />
            <feDiffuseLighting in="noise" lighting-color="#e5be84" surfaceScale="1.35">
              <feDistantLight azimuth="50" elevation="58" />
            </feDiffuseLighting>
            <feColorMatrix type="saturate" values="0.38" />
          </filter>

          <radialGradient id="cb-espresso-deep-grad" cx="50%" cy="44%" r="68%">
            <stop offset="0%" stop-color="#2F2218" />
            <stop offset="46%" stop-color="#1E1610" />
            <stop offset="82%" stop-color="#130E0A" />
            <stop offset="100%" stop-color="#0C0907" />
          </radialGradient>
        </defs>
      </svg>

      <!-- Navbar (Original structure: brand, Facebook link, nav items — Deep Espresso styling) -->
      <header class="cb-navbar" [class.scrolled]="isScrolled">
        <div class="cb-container cb-nav-inner">
          <div class="cb-nav-right">
            <button
              type="button"
              class="cb-toggler"
              (click)="menuOpen = !menuOpen"
              [attr.aria-expanded]="menuOpen"
              aria-label="תפריט ניווט"
            >
              <span></span><span></span><span></span>
            </button>
            <a href="#cb-hero" class="cb-brand" (click)="scrollTo($event, 'cb-hero')">
              <span class="cb-brand-flame" aria-hidden="true"></span>
              <span>לזכרו</span>
            </a>
          </div>

          <nav class="cb-nav-links" [class.open]="menuOpen" aria-label="ניווט ראשי">
            <a href="#cb-about" (click)="scrollTo($event, 'cb-about')">על גדי</a>
            <a href="#cb-videos" (click)="scrollTo($event, 'cb-videos')">סרטונים</a>
            <a href="#cb-gallery" (click)="scrollTo($event, 'cb-gallery')">גלריה</a>
            <a href="#cb-battle-story" (click)="scrollTo($event, 'cb-battle-story')">סיפור הגבורה</a>
            <a href="#cb-candles" class="cb-nav-candle" (click)="scrollTo($event, 'cb-candles')">הדלקת נר</a>
          </nav>

          <div class="cb-nav-actions">
            <button
              type="button"
              class="cb-beta-toggle"
              [class.active]="isBetaMode"
              (click)="toggleBetaMode()"
              [attr.aria-pressed]="isBetaMode"
            >
              {{ isBetaMode ? "חזרה לאתר הרגיל" : "גרסת בטא" }}
            </button>
            <a
              [href]="content.facebookGroupUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="cb-fb"
              aria-label="קבוצת הפייסבוק לזכרו של גדי"
            >
              <i class="fab fa-facebook-square"></i>
            </a>
          </div>
        </div>
      </header>

      <main id="main-content">
      <!-- Hero Section (Original 2-column layout with iconic pop-out circular portrait, in Deep Espresso palette) -->
      <section id="cb-hero" class="cb-hero">
        <div class="cb-hero-glow" aria-hidden="true"></div>
        <div class="cb-container cb-hero-grid">
          <div class="cb-hero-visual">
            <div class="cb-portrait-circle">
              <div class="cb-circle-halo" aria-hidden="true"></div>
              <img [src]="content.heroCutoutImage" [alt]="content.heroPortraitAlt" class="cb-hero-image" />
            </div>
          </div>

          <div class="cb-hero-text">
            <h1 class="cb-hero-title">{{ content.fullName }}</h1>
            <p class="cb-hero-subtitle">{{ content.heroSubtitle }}</p>
            <div class="cb-hero-details">
              <p class="cb-hero-years">1983 – 2002</p>
              <p class="cb-hero-tagline">{{ content.heroTagline }}</p>
            </div>
            <div class="cb-hero-cta">
              <a href="#cb-candles" class="cb-btn-amber cb-hero-candle-btn" (click)="scrollTo($event, 'cb-candles')">
                הדלקת נר זיכרון
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- About Section (Subtle photo-integrated interlocking zig-zag on Deep Espresso Candlelit Parchment) -->
      <section id="cb-about" class="cb-section cb-about-section">
        <div class="cb-container">
          <h2 class="cb-sr-only">על גדי רחמים ז"ל</h2>
          <div class="cb-about-flow">
            <div class="cb-about-row cb-about-row-first">
              <div class="cb-parchment-card">
                <svg class="cb-parchment-svg" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true">
                  <g filter="url(#cb-espresso-edge)">
                    <path
                      d="M15,16 Q115,8 202,13 Q295,18 385,14 Q391,130 386,246 Q285,252 198,247 Q105,242 14,248 Q8,132 15,16 Z"
                      fill="url(#cb-espresso-deep-grad)"
                    />
                    <path
                      d="M15,16 Q115,8 202,13 Q295,18 385,14 Q391,130 386,246 Q285,252 198,247 Q105,242 14,248 Q8,132 15,16 Z"
                      fill="#ecc78a"
                      opacity="0.16"
                      filter="url(#cb-espresso-grain)"
                    />
                  </g>
                </svg>
                <div class="cb-parchment-content">
                  <div class="cb-card-accent" aria-hidden="true"></div>
                  <p>{{ content.aboutParagraphs[0] }}</p>
                </div>
              </div>

              <div class="cb-about-photo-slot cb-photo-slot-down">
                <figure class="cb-about-photo-frame">
                  <div class="cb-about-photo-inner">
                    <img
                      src="assets/images/personal/5.jpg"
                      alt='גדי רחמים ז"ל בילדותו מחייך'
                      class="cb-about-photo-img-boy"
                      loading="lazy"
                    />
                  </div>
                </figure>
              </div>
            </div>

            <div class="cb-about-row cb-about-row-second">
              <div class="cb-about-photo-slot cb-photo-slot-up">
                <figure class="cb-about-photo-frame">
                  <div class="cb-about-photo-inner">
                    <img
                      src="assets/images/personal/3.jpg"
                      alt='גדי רחמים ז"ל מחייך בחיק המשפחה'
                      class="cb-about-photo-img-family"
                      loading="lazy"
                    />
                  </div>
                </figure>
              </div>

              <div class="cb-parchment-card">
                <svg class="cb-parchment-svg" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true">
                  <g filter="url(#cb-espresso-edge)">
                    <path
                      d="M14,15 Q110,19 205,12 Q302,7 386,15 Q392,128 385,245 Q292,251 196,246 Q98,252 15,245 Q9,134 14,15 Z"
                      fill="url(#cb-espresso-deep-grad)"
                    />
                    <path
                      d="M14,15 Q110,19 205,12 Q302,7 386,15 Q392,128 385,245 Q292,251 196,246 Q98,252 15,245 Q9,134 14,15 Z"
                      fill="#ecc78a"
                      opacity="0.16"
                      filter="url(#cb-espresso-grain)"
                    />
                  </g>
                </svg>
                <div class="cb-parchment-content">
                  <div class="cb-card-accent" aria-hidden="true"></div>
                  <p>{{ content.aboutParagraphs[1] }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Videos Section (Self-hosted HLS memorial video in Candlelight cinema frame) -->
      <section id="cb-videos" class="cb-section cb-section-deep">
        <div class="cb-container">
          <h2 class="cb-section-title">סרטון הנצחה</h2>
          <div class="cb-video-wrap">
            <div class="cb-video-aspect">
              <app-memorial-video-player
                [src]="content.videoHlsUrl"
                [poster]="content.videoPosterUrl"
                [title]="content.videoTitle"
                [durationLabel]="content.videoDurationLabel"
                [aspectRatio]="content.videoAspectRatio"
                [downloadUrl]="content.videoDownloadUrl"
                [downloadFilename]="content.videoDownloadFilename"
              ></app-memorial-video-player>
            </div>
          </div>
          <div class="cb-video-actions">
            <a
              class="cb-video-download-btn"
              [href]="content.videoDownloadUrl"
              [attr.download]="content.videoDownloadFilename"
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>הורדת סרטון ההנצחה לצפייה אופליין</span>
              <span class="cb-video-download-meta" dir="ltr">MP4 • {{ content.videoDownloadSizeLabel }}</span>
            </a>
          </div>
        </div>
      </section>

      <!-- Gallery Section (Candlelight 4-col / 2-col grid with 8-photo preview + expand toggle & Lightbox) -->
      <section id="cb-gallery" class="cb-section">
        <div class="cb-container">
          <div class="cb-gallery-head">
            <span class="cb-gallery-label">אלבום זיכרון</span>
            <h2 class="cb-section-title cb-gallery-title">גלריית תמונות</h2>
          </div>

          <div class="cb-gallery">
            <button
              type="button"
              class="cb-photo"
              *ngFor="let photo of visiblePhotos; let idx = index"
              (click)="openLightbox(idx)"
              [attr.aria-label]="'פתח ' + photo.alt"
            >
              <img [src]="photo.src" [alt]="photo.alt" loading="lazy" />
              <span class="cb-photo-shine"></span>
            </button>
          </div>

          <div class="cb-center-action" *ngIf="content.photos.length > 8">
            <button type="button" class="cb-btn-ghost" (click)="showAllPhotos = !showAllPhotos">
              {{ showAllPhotos ? "הצג פחות תמונות" : "לכל התמונות (" + content.photos.length + ")" }}
            </button>
          </div>
        </div>
      </section>

      <!-- Battle Story Section (default untouched; swapped to BetaBattleComponent when isBetaMode is active) -->
      <ng-container *ngIf="!isBetaMode; else betaBattleSection">
        <section id="cb-battle-story" class="cb-section cb-section-deep">
          <div class="cb-container">
            <div class="cb-story-sheet">
              <svg class="cb-parchment-svg" viewBox="0 0 800 900" preserveAspectRatio="none" aria-hidden="true">
                <g filter="url(#cb-espresso-edge-tall)">
                  <path
                    d="M22,12 Q210,6 402,11 Q605,15 778,10 Q786,230 780,452 Q788,680 779,884 Q590,891 398,886 Q205,880 20,887 Q13,670 21,448 Q12,225 22,12 Z"
                    fill="url(#cb-espresso-deep-grad)"
                  />
                  <path
                    d="M22,12 Q210,6 402,11 Q605,15 778,10 Q786,230 780,452 Q788,680 779,884 Q590,891 398,886 Q205,880 20,887 Q13,670 21,448 Q12,225 22,12 Z"
                    fill="#ecc78a"
                    opacity="0.15"
                    filter="url(#cb-espresso-grain)"
                  />
                </g>
              </svg>
              <div class="cb-parchment-content">
                <h2 class="cb-section-title cb-story-title">סיפור הגבורה</h2>
                <div class="cb-story-divider" aria-hidden="true"></div>

                <div class="cb-story-body">
                  <p *ngFor="let ch of content.battleChapters">{{ ch.text }}</p>
                </div>

                <div class="cb-medal-callout">
                  <span class="cb-medal-icon" aria-hidden="true"><i class="fas fa-award"></i></span>
                  <p>{{ content.medalCitation }}</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </ng-container>
      <ng-template #betaBattleSection>
        <app-beta-battle id="cb-battle-story" class="cb-beta-anchor"></app-beta-battle>
      </ng-template>

      <!-- Candle Memorial Section (Candlelight glowing Candle Sanctuary + clean pagination) -->
      <section id="cb-candles" class="cb-section cb-sanctuary">
        <div class="cb-container">
          <div class="cb-candle-head">
            <span class="cb-candle-label">אור של זיכרון</span>
            <h2 class="cb-section-title cb-candle-title">הדליקו נר זיכרון לגדי</h2>
            <p class="cb-candle-count" *ngIf="candles.length > 0">
              {{ candles.length }} נרות דולקים לזכרו
            </p>
          </div>

          <div class="cb-form-card" *ngIf="!submitted">
            <form (ngSubmit)="submitCandle()" class="cb-form">
              <input
                type="text"
                name="cbName"
                [(ngModel)]="formName"
                placeholder="שמך"
                required
              />
              <textarea
                name="cbMsg"
                rows="3"
                [(ngModel)]="formMessage"
                placeholder="תרצו להוסיף כמה מילים לזכרו? (לא חובה)"
              ></textarea>
              <button type="submit" class="cb-btn-amber" [disabled]="submitting || !formName.trim()">
                {{ submitting ? "מדליק נר..." : "הדלקת נר" }}
              </button>
            </form>
          </div>

          <div class="cb-thanks" *ngIf="submitted">
            <div class="cb-living-candle cb-living-candle-lg" aria-hidden="true">
              <span class="cb-aura"></span>
              <span class="cb-fl"></span>
              <span class="cb-stick"></span>
            </div>
            <h3>תודה שהקדשת רגע להדליק נר ולהוסיף אור</h3>
            <button type="button" class="cb-btn-ghost" (click)="submitted = false">הדלקת נר נוסף</button>
          </div>

          <div class="cb-candle-wall" *ngIf="pagedCandles.length > 0">
            <article class="cb-lit-card" *ngFor="let candle of pagedCandles; let i = index">
              <div class="cb-living-candle" aria-hidden="true">
                <span class="cb-aura"></span>
                <span class="cb-fl"></span>
                <span class="cb-stick"></span>
              </div>
              <h3>{{ candle.submitterName || "אורח/ת" }}</h3>
              <time>{{ candle.lightingDate | date : "dd/MM/yyyy" }}</time>
              <p *ngIf="candle.message">{{ getMsg(candle.message, i) }}</p>
              <button
                type="button"
                class="cb-more"
                *ngIf="isLong(candle.message)"
                (click)="toggleExpand(i)"
              >
                {{ expanded[pageKey(i)] ? "הצג פחות" : "קרא עוד" }}
              </button>
            </article>
          </div>

          <div class="cb-pager" *ngIf="totalPages > 1">
            <button type="button" (click)="prevPage()" [disabled]="currentPage === 0">הקודם</button>
            <span>עמוד {{ currentPage + 1 }} מתוך {{ totalPages }}</span>
            <button type="button" (click)="nextPage()" [disabled]="currentPage >= totalPages - 1">הבא</button>
          </div>
        </div>
      </section>
      </main>

      <!-- Footer (Original concise centered footer in Candlelight dark styling) -->
      <footer class="cb-footer">
        <div class="cb-container">
          <p class="cb-footer-text">{{ content.footerText }}</p>
          <nav class="cb-footer-sources" aria-label="מקורות הנצחה רשמיים">
            <a
              href="https://www.izkor.gov.il/%D7%92%D7%93%20%D7%A8%D7%97%D7%9E%D7%99%D7%9D/en_83d1e56b84f2e7209cce80bcf12f397c"
              target="_blank"
              rel="noopener noreferrer"
            >
              דף יזכור הרשמי (משרד הביטחון)
            </a>
            <span class="cb-footer-sep" aria-hidden="true">·</span>
            <a
              href="https://www.gvura.org/a344441-%D7%A1%D7%9E-%D7%A9-%D7%92%D7%93-%D7%A8%D7%97%D7%9E%D7%99%D7%9D-%D7%96-%D7%9C"
              target="_blank"
              rel="noopener noreferrer"
            >
              דף עיטור האומץ (אתר הגבורה)
            </a>
          </nav>
        </div>
      </footer>

      <!-- Lightbox -->
      <div
        class="cb-lightbox"
        *ngIf="lightboxIndex !== null"
        (click)="closeLightbox()"
        role="dialog"
        aria-modal="true"
        aria-label="תצוגת תמונה מוגדלת"
      >
        <div class="cb-lb-wrap" (click)="$event.stopPropagation()">
          <button type="button" class="cb-lb-close" (click)="closeLightbox()" aria-label="סגור">×</button>
          <button type="button" class="cb-lb-arrow cb-lb-prev" (click)="prevPhoto()" aria-label="תמונה קודמת">
            &#8594;
          </button>
          <img [src]="content.photos[lightboxIndex].src" [alt]="content.photos[lightboxIndex].alt" />
          <button type="button" class="cb-lb-arrow cb-lb-next" (click)="nextPhoto()" aria-label="תמונה הבאה">
            &#8592;
          </button>
          <span class="cb-lb-count">{{ lightboxIndex + 1 }} / {{ content.photos.length }}</span>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .cb-root {
        --cb-bg: #0e0b09;
        --cb-bg-deep: #0a0806;
        --cb-surface: #18120e;
        --cb-surface-warm: #211912;
        --cb-amber: #e2a753;
        --cb-amber-hover: #f0be74;
        --cb-amber-soft: rgba(190, 134, 78, 0.28);
        --cb-btn-text: #0e0b09;
        --cb-heading: #e8cea2;
        --cb-text: #e0d6c8;
        --cb-subtitle: #d2c6b6;
        --cb-parchment-text: #e0d6c8;
        --cb-muted: #a69888;
        --cb-border: rgba(224, 214, 200, 0.11);
        --cb-border-soft: rgba(224, 214, 200, 0.08);
        --cb-nav-bg: rgba(14, 11, 9, 0.86);
        --cb-nav-bg-scrolled: rgba(11, 8, 6, 0.96);
        --cb-nav-link: rgba(224, 214, 200, 0.84);
        --cb-glow-rgb: 190, 134, 78;
        --cb-parchment-center: #2f2218;
        --cb-parchment-mid: #1e1610;
        --cb-parchment-edge: #0c0907;
        --cb-footer-bg: #080605;
        --cb-input-bg: #0e0b09;
        font-family: "Segoe UI", "Arial Hebrew", Arial, sans-serif;
        background-color: var(--cb-bg);
        color: var(--cb-text);
        min-height: 100vh;
        text-align: right;
        line-height: 1.75;
        overflow-x: clip;
      }

      .cb-svg-defs {
        position: absolute;
        width: 0;
        height: 0;
        pointer-events: none;
        overflow: hidden;
      }

      .cb-sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }

      .cb-container {
        width: 100%;
        max-width: 1280px;
        margin: 0 auto;
        padding: 0 28px;
      }

      /* Navbar */
      .cb-navbar {
        position: fixed;
        inset: 0 0 auto 0;
        z-index: 900;
        background: var(--cb-nav-bg);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border-bottom: 1px solid var(--cb-border-soft);
        transition: background-color 0.25s ease, box-shadow 0.25s ease;
      }

      .cb-navbar.scrolled {
        background: var(--cb-nav-bg-scrolled);
        box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45);
      }

      .cb-nav-inner {
        height: 56px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }

      .cb-nav-right {
        display: flex;
        align-items: center;
        gap: 14px;
      }

      .cb-brand {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        text-decoration: none;
        color: var(--cb-heading);
        font-weight: 700;
        font-size: 1.25rem;
      }

      .cb-brand-flame {
        width: 7px;
        height: 12px;
        border-radius: 50% 50% 35% 35%;
        background: radial-gradient(circle at 50% 70%, #fff7d6, var(--cb-amber) 60%, #c26a19);
        box-shadow: 0 0 10px rgba(var(--cb-glow-rgb), 0.75);
        animation: cbFlicker 1.3s ease-in-out infinite alternate;
      }

      .cb-nav-links {
        display: flex;
        align-items: center;
        gap: 20px;
        margin-right: auto;
        margin-left: 20px;
      }

      .cb-nav-links a {
        text-decoration: none;
        color: var(--cb-nav-link);
        font-size: 0.95rem;
        font-weight: 500;
        transition: color 0.2s ease;
      }

      .cb-nav-links a:hover {
        color: var(--cb-amber);
      }

      .cb-nav-links a.cb-nav-candle {
        color: var(--cb-btn-text);
        background: var(--cb-amber);
        padding: 5px 14px;
        border-radius: 999px;
        font-weight: 700;
      }

      .cb-nav-links a.cb-nav-candle:hover {
        background: var(--cb-amber-hover);
        color: var(--cb-btn-text);
      }

      .cb-fb {
        color: var(--cb-nav-link);
        font-size: 1.3rem;
        line-height: 1;
        transition: color 0.2s ease;
      }

      .cb-fb:hover {
        color: var(--cb-amber);
      }

      .cb-nav-actions {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-shrink: 0;
      }

      .cb-beta-toggle {
        background: transparent;
        color: var(--cb-muted);
        border: 1px solid rgba(224, 214, 200, 0.22);
        border-radius: 999px;
        padding: 4px 11px;
        font-size: 0.76rem;
        font-weight: 500;
        line-height: 1.25;
        white-space: nowrap;
        cursor: pointer;
        transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;
      }

      .cb-beta-toggle:hover {
        color: var(--cb-heading);
        border-color: rgba(226, 167, 83, 0.5);
      }

      .cb-beta-toggle.active {
        color: var(--cb-amber);
        border-color: rgba(226, 167, 83, 0.6);
        background: rgba(226, 167, 83, 0.1);
      }

      .cb-beta-anchor {
        display: block;
        scroll-margin-top: 60px;
      }

      .cb-toggler {
        display: none;
        width: 36px;
        height: 36px;
        border: 1px solid var(--cb-border);
        border-radius: 8px;
        background: transparent;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;
        cursor: pointer;
      }

      .cb-toggler span {
        width: 20px;
        height: 2px;
        background: var(--cb-text);
      }

      /* Hero — Original 2-column split + pop-out circular portrait */
      .cb-hero {
        position: relative;
        padding: 108px 0 58px;
        overflow: hidden;
      }

      .cb-hero-glow {
        position: absolute;
        top: -40px;
        left: 22%;
        width: 560px;
        height: 520px;
        background: radial-gradient(
          circle,
          rgba(var(--cb-glow-rgb), 0.14) 0%,
          rgba(var(--cb-glow-rgb), 0.03) 45%,
          transparent 72%
        );
        pointer-events: none;
      }

      .cb-hero-grid {
        position: relative;
        display: grid;
        grid-template-columns: 1.05fr 0.95fr;
        align-items: center;
        gap: 40px;
      }

      .cb-hero-title {
        font-size: clamp(2.15rem, 4.4vw, 3.5rem);
        font-weight: 700;
        color: var(--cb-heading);
        text-shadow: 0 2px 18px rgba(var(--cb-glow-rgb), 0.09);
        margin: 0 0 12px;
        line-height: 1.12;
      }

      .cb-hero-subtitle {
        font-size: 1.2rem;
        line-height: 1.56;
        color: var(--cb-subtitle);
        margin: 0 0 16px;
        max-width: 580px;
      }

      .cb-hero-details {
        border-right: 2px solid var(--cb-amber);
        padding-right: 14px;
      }

      .cb-hero-years {
        font-size: 1.18rem;
        line-height: 1.3;
        font-weight: 700;
        color: var(--cb-amber);
        margin: 0 0 2px;
        direction: ltr;
        unicode-bidi: isolate;
        text-align: right;
      }

      .cb-hero-tagline {
        font-size: 1.04rem;
        line-height: 1.35;
        color: var(--cb-text);
        margin: 0;
      }

      .cb-hero-cta {
        display: flex;
        align-items: center;
        justify-content: flex-start;
        flex-wrap: wrap;
        gap: 14px;
        margin-top: 16px;
      }

      .cb-hero-candle-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        text-decoration: none;
        padding: 8px 20px;
        font-size: 0.94rem;
        line-height: 1.25;
      }

      /* Iconic pop-out circular portrait from original hero */
      .cb-hero-visual {
        display: flex;
        justify-content: center;
        align-items: center;
        padding-top: 26px;
      }

      .cb-portrait-circle {
        position: relative;
        width: 370px;
        height: 370px;
        border-radius: 50%;
        background: radial-gradient(
          circle at 50% 38%,
          var(--cb-parchment-center) 0%,
          var(--cb-parchment-mid) 72%,
          var(--cb-bg) 100%
        );
        border: 1.5px solid rgba(var(--cb-glow-rgb), 0.36);
        box-shadow: 0 0 65px rgba(var(--cb-glow-rgb), 0.14), inset 0 0 36px rgba(var(--cb-glow-rgb), 0.08);
        display: flex;
        align-items: flex-end;
        justify-content: center;
      }

      .cb-circle-halo {
        position: absolute;
        inset: -14px;
        border-radius: 50%;
        border: 1px dashed rgba(var(--cb-glow-rgb), 0.24);
        pointer-events: none;
      }

      .cb-hero-image {
        position: relative;
        width: 84%;
        height: 118%;
        object-fit: contain;
        object-position: bottom center;
        transform: translateY(-2px);
        filter: drop-shadow(0 16px 26px rgba(0, 0, 0, 0.58));
        clip-path: inset(-30% 0 0 0 round 0 0 185px 185px);
      }

      /* Shared Section Styles */
      .cb-section {
        padding: 84px 0;
        scroll-margin-top: 60px;
      }

      .cb-section-deep {
        background: var(--cb-bg-deep);
        border-top: 1px solid var(--cb-border);
        border-bottom: 1px solid var(--cb-border);
      }

      .cb-section-title {
        font-size: clamp(1.9rem, 3.2vw, 2.55rem);
        font-weight: 700;
        color: var(--cb-heading);
        text-shadow: 0 2px 18px rgba(var(--cb-glow-rgb), 0.09);
        text-align: center;
        margin: 0 0 38px;
      }

      /* About — Subtle Photo-Integrated Interlocking Zig-Zag on Candlelit Parchment */
      .cb-about-section {
        padding-top: 40px;
      }

      .cb-about-flow {
        max-width: 1120px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 34px;
      }

      .cb-about-row {
        display: grid;
        align-items: center;
        gap: 36px;
      }

      .cb-about-row-first {
        grid-template-columns: minmax(0, 1.38fr) minmax(240px, 0.62fr);
      }

      .cb-about-row-second {
        grid-template-columns: minmax(240px, 0.62fr) minmax(0, 1.38fr);
        margin-top: -12px;
      }

      .cb-about-photo-slot {
        display: flex;
        justify-content: center;
        align-items: center;
      }

      .cb-photo-slot-down {
        transform: translateY(16px);
      }

      .cb-photo-slot-up {
        transform: translateY(-16px);
      }

      .cb-about-photo-frame {
        position: relative;
        display: block;
        width: 100%;
        max-width: 296px;
        margin: 0;
        padding: 7px;
        border-radius: 14px;
        background: linear-gradient(155deg, rgba(47, 34, 24, 0.72) 0%, rgba(18, 13, 10, 0.88) 100%);
        border: 1px solid rgba(var(--cb-glow-rgb), 0.22);
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.48), 0 0 28px rgba(var(--cb-glow-rgb), 0.06);
      }

      .cb-about-photo-inner {
        position: relative;
        display: block;
        border-radius: 9px;
        overflow: hidden;
        aspect-ratio: 5 / 4;
        background: var(--cb-surface);
      }

      .cb-about-photo-inner::after {
        content: "";
        position: absolute;
        inset: 0;
        box-shadow: inset 0 0 28px rgba(10, 8, 6, 0.42);
        pointer-events: none;
      }

      .cb-about-photo-inner img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        filter: brightness(0.91) contrast(1.02) saturate(0.92);
      }

      .cb-about-photo-img-boy {
        object-position: center 22%;
        transform: scale(1.06);
      }

      .cb-about-photo-img-family {
        object-position: center 24%;
      }

      .cb-parchment-card {
        position: relative;
        isolation: isolate;
        padding: 44px 46px;
        color: var(--cb-parchment-text);
      }

      .cb-parchment-card::before,
      .cb-story-sheet::before {
        content: "";
        position: absolute;
        inset: -18px;
        z-index: -2;
        background: radial-gradient(ellipse at 50% 48%, rgba(var(--cb-glow-rgb), 0.06), transparent 68%);
        pointer-events: none;
      }

      .cb-parchment-svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        z-index: -1;
        overflow: visible;
        pointer-events: none;
        filter: drop-shadow(0 18px 36px rgba(0, 0, 0, 0.55));
      }

      .cb-parchment-content {
        position: relative;
        z-index: 1;
      }

      .cb-card-accent {
        width: 44px;
        height: 2px;
        background: linear-gradient(270deg, var(--cb-amber), transparent);
        opacity: 0.72;
        margin-bottom: 18px;
      }

      .cb-parchment-card p {
        margin: 0;
        font-size: 1.16rem;
        line-height: 1.9;
        color: var(--cb-parchment-text);
      }

      /* Gallery — Candlelight 4-column grid with 8-photo preview + expand toggle */
      .cb-gallery-head {
        text-align: center;
        margin-bottom: 38px;
      }

      .cb-gallery-label {
        display: block;
        color: var(--cb-amber);
        font-size: 0.9rem;
        letter-spacing: 0.08em;
        margin-bottom: 6px;
      }

      .cb-gallery-title {
        margin-bottom: 0;
      }

      .cb-gallery {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 16px;
      }

      .cb-photo {
        position: relative;
        padding: 0;
        border: 1px solid var(--cb-border);
        border-radius: 12px;
        overflow: hidden;
        background: var(--cb-surface);
        aspect-ratio: 4 / 3;
        cursor: pointer;
        width: 100%;
        display: block;
      }

      .cb-photo img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        filter: brightness(0.92);
        transition: transform 0.45s ease, filter 0.3s ease;
      }

      .cb-photo:hover img {
        transform: scale(1.06);
        filter: brightness(1.03);
      }

      .cb-center-action {
        text-align: center;
        margin-top: 32px;
      }

      /* Video — Centered self-hosted HLS memorial showcase */
      .cb-video-wrap {
        max-width: min(920px, calc((100vh - 130px) * 1.25));
        margin: 0 auto;
        padding: 12px;
        border-radius: 16px;
        background: var(--cb-surface);
        border: 1px solid rgba(var(--cb-glow-rgb), 0.22);
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
      }

      .cb-video-aspect {
        position: relative;
        border-radius: 10px;
        overflow: hidden;
        background: #000;
      }

      .cb-video-actions {
        display: flex;
        justify-content: center;
        margin-top: 20px;
      }

      .cb-video-download-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 10px;
        padding: 11px 24px;
        border-radius: 999px;
        background: rgba(24, 18, 14, 0.92);
        border: 1px solid rgba(var(--cb-glow-rgb), 0.38);
        color: var(--cb-heading);
        font-size: 0.96rem;
        font-weight: 600;
        text-decoration: none;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.38);
        transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease,
          box-shadow 0.2s ease, transform 0.2s ease;
      }

      .cb-video-download-btn:hover,
      .cb-video-download-btn:focus-visible {
        background: rgba(33, 25, 18, 0.98);
        border-color: var(--cb-amber);
        color: #f6e6c6;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5), 0 0 20px rgba(226, 167, 83, 0.2);
        transform: translateY(-1px);
        outline: none;
      }

      .cb-video-download-meta {
        font-size: 0.8rem;
        font-weight: 500;
        color: var(--cb-subtitle);
        background: rgba(226, 167, 83, 0.14);
        border: 1px solid rgba(226, 167, 83, 0.24);
        padding: 2px 10px;
        border-radius: 999px;
      }

      /* Battle Story — Original cohesive single-sheet narrative flow on Candlelit Parchment (+50px top & bottom) */
      .cb-story-sheet {
        position: relative;
        isolation: isolate;
        max-width: 940px;
        margin: 0 auto;
        padding: 114px 68px 114px;
        color: var(--cb-parchment-text);
      }

      .cb-story-title {
        margin-bottom: 16px;
        color: var(--cb-heading);
        font-weight: 800;
        text-shadow: 0 2px 18px rgba(var(--cb-glow-rgb), 0.09);
      }

      .cb-story-divider {
        width: 64px;
        height: 2px;
        background: var(--cb-amber);
        margin: 0 auto 34px;
        opacity: 0.78;
      }

      .cb-story-body p {
        font-size: 1.14rem;
        line-height: 1.92;
        color: var(--cb-parchment-text);
        margin: 0 0 22px;
      }

      .cb-story-body p:last-child {
        margin-bottom: 0;
      }

      .cb-medal-callout {
        margin-top: 34px;
        padding: 22px 26px;
        border-radius: 12px;
        background: rgba(var(--cb-glow-rgb), 0.09);
        border-right: 3px solid var(--cb-amber);
        display: flex;
        align-items: center;
        gap: 16px;
      }

      .cb-medal-icon {
        color: var(--cb-amber);
        font-size: 1.45rem;
        flex-shrink: 0;
      }

      .cb-medal-callout p {
        margin: 0;
        font-size: 1.18rem;
        font-weight: 600;
        line-height: 1.65;
        color: var(--cb-heading);
      }

      /* Candle Sanctuary (Candlelight candle wall & pagination) */
      .cb-sanctuary {
        background: radial-gradient(circle at 50% 0%, rgba(var(--cb-glow-rgb), 0.08), transparent 55%), var(--cb-bg);
      }

      .cb-candle-head {
        text-align: center;
        margin-bottom: 40px;
      }

      .cb-candle-label {
        display: block;
        color: var(--cb-amber);
        font-size: 0.9rem;
        letter-spacing: 0.08em;
        margin-bottom: 6px;
      }

      .cb-candle-title {
        margin-bottom: 8px;
      }

      .cb-candle-count {
        color: var(--cb-muted);
        margin: 0;
        font-size: 1rem;
      }

      .cb-form-card {
        max-width: 500px;
        margin: 0 auto 48px;
        background: var(--cb-surface);
        border: 1px solid var(--cb-border);
        border-radius: 16px;
        padding: 28px;
      }

      .cb-form {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .cb-form input,
      .cb-form textarea {
        width: 100%;
        background: var(--cb-input-bg);
        border: 1px solid var(--cb-border);
        border-radius: 10px;
        padding: 12px 14px;
        color: var(--cb-text);
        font-family: inherit;
        font-size: 1rem;
        -webkit-appearance: none;
        appearance: none;
      }

      .cb-form input:focus,
      .cb-form textarea:focus {
        outline: none;
        border-color: var(--cb-amber);
      }

      .cb-btn-amber {
        background: var(--cb-amber);
        color: var(--cb-btn-text);
        border: 1px solid var(--cb-amber);
        border-radius: 999px;
        padding: 12px 28px;
        font-size: 1rem;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.22s ease;
      }

      .cb-btn-amber:hover:not(:disabled) {
        background: var(--cb-amber-hover);
        color: var(--cb-btn-text);
        transform: translateY(-1px);
        box-shadow: 0 10px 26px rgba(var(--cb-glow-rgb), 0.28);
      }

      .cb-btn-amber:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .cb-btn-ghost {
        background: transparent;
        color: var(--cb-text);
        border: 1px solid var(--cb-border);
        border-radius: 999px;
        padding: 12px 28px;
        font-size: 0.96rem;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.25s ease;
      }

      .cb-btn-ghost:hover {
        border-color: var(--cb-amber);
        color: var(--cb-amber);
      }

      .cb-thanks {
        max-width: 460px;
        margin: 0 auto 44px;
        text-align: center;
        background: var(--cb-surface);
        border: 1px solid var(--cb-amber-soft);
        border-radius: 16px;
        padding: 34px 24px;
      }

      .cb-thanks h3 {
        font-weight: 700;
        color: var(--cb-heading);
        margin: 16px 0 18px;
      }

      .cb-candle-wall {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 20px;
      }

      .cb-lit-card {
        background: linear-gradient(180deg, rgba(var(--cb-glow-rgb), 0.07) 0%, var(--cb-surface) 48%);
        border: 1px solid var(--cb-border);
        border-radius: 16px;
        padding: 26px 22px;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
      }

      .cb-living-candle {
        position: relative;
        width: 44px;
        height: 58px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-end;
        margin-bottom: 14px;
      }

      .cb-living-candle-lg {
        margin: 0 auto;
        transform: scale(1.2);
      }

      .cb-aura {
        position: absolute;
        top: -4px;
        width: 46px;
        height: 46px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(var(--cb-glow-rgb), 0.42) 0%, transparent 70%);
        animation: cbPulse 2.4s ease-in-out infinite alternate;
      }

      .cb-fl {
        position: relative;
        width: 10px;
        height: 20px;
        border-radius: 50% 50% 35% 35%;
        background: radial-gradient(circle at 50% 72%, #fffce8 0%, #f7be59 55%, #d67617 100%);
        margin-bottom: 3px;
        animation: cbFlicker 1.3s ease-in-out infinite alternate;
      }

      .cb-stick {
        width: 16px;
        height: 26px;
        border-radius: 3px 3px 4px 4px;
        background: linear-gradient(90deg, #b8b2a6 0%, #f2ece1 50%, #9b9588 100%);
      }

      @keyframes cbFlicker {
        0% {
          transform: scale(0.96, 1.02) rotate(-3.2deg);
        }
        100% {
          transform: scale(1.06, 0.96) rotate(3.2deg);
        }
      }

      @keyframes cbPulse {
        0% {
          opacity: 0.65;
          transform: scale(0.94);
        }
        100% {
          opacity: 1;
          transform: scale(1.08);
        }
      }

      .cb-lit-card h3 {
        margin: 0 0 2px;
        font-size: 1.08rem;
        color: var(--cb-heading);
      }

      .cb-lit-card time {
        font-size: 0.84rem;
        color: var(--cb-amber);
        margin-bottom: 10px;
      }

      .cb-lit-card p {
        margin: 0;
        font-size: 0.98rem;
        color: var(--cb-subtitle);
        line-height: 1.65;
        white-space: pre-line;
      }

      .cb-more {
        margin-top: 8px;
        background: none;
        border: none;
        color: var(--cb-amber);
        font-size: 0.88rem;
        cursor: pointer;
      }

      .cb-pager {
        margin-top: 34px;
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 16px;
      }

      .cb-pager button {
        background: var(--cb-surface);
        border: 1px solid var(--cb-border);
        color: var(--cb-text);
        border-radius: 999px;
        padding: 8px 20px;
        cursor: pointer;
        transition: border-color 0.2s ease, color 0.2s ease;
      }

      .cb-pager button:hover:not(:disabled) {
        border-color: var(--cb-amber);
        color: var(--cb-amber);
      }

      .cb-pager button:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }

      /* Footer */
      .cb-footer {
        background: var(--cb-footer-bg);
        border-top: 1px solid var(--cb-border);
        padding: 32px 0;
        text-align: center;
      }

      .cb-footer-text {
        margin: 0;
        color: var(--cb-muted);
        font-size: 0.98rem;
      }

      .cb-footer-sources {
        margin-top: 10px;
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        align-items: center;
        gap: 8px 12px;
        font-size: 0.84rem;
      }

      .cb-footer-sources a {
        color: var(--cb-muted);
        text-decoration: none;
        border-bottom: 1px solid transparent;
        transition: color 0.2s ease, border-color 0.2s ease;
      }

      .cb-footer-sources a:hover {
        color: var(--cb-amber);
        border-bottom-color: rgba(226, 167, 83, 0.45);
      }

      .cb-footer-sep {
        color: rgba(166, 152, 136, 0.45);
      }

      /* Lightbox */
      .cb-lightbox {
        position: fixed;
        inset: 0;
        z-index: 2200;
        background: rgba(8, 6, 5, 0.95);
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .cb-lb-wrap {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .cb-lb-wrap img {
        max-width: 84vw;
        max-height: 82vh;
        object-fit: contain;
        border-radius: 8px;
      }

      .cb-lb-close {
        position: fixed;
        top: 22px;
        left: 24px;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        border: 1px solid var(--cb-border);
        background: rgba(24, 18, 14, 0.88);
        color: #fff;
        font-size: 1.6rem;
        line-height: 1;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }

      .cb-lb-arrow {
        position: fixed;
        top: 50%;
        transform: translateY(-50%);
        width: 46px;
        height: 46px;
        border-radius: 50%;
        border: 1px solid var(--cb-border);
        background: rgba(24, 18, 14, 0.88);
        color: #fff;
        font-size: 1.3rem;
        line-height: 1;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }

      .cb-lb-prev {
        right: 18px;
      }

      .cb-lb-next {
        left: 18px;
      }

      .cb-lb-count {
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        color: var(--cb-muted);
        font-size: 0.9rem;
        direction: ltr;
        unicode-bidi: isolate;
      }

      /* Responsive */
      @media (max-width: 960px) {
        .cb-hero {
          padding: 78px 0 42px;
        }
        .cb-hero-grid {
          grid-template-columns: 1fr;
          text-align: center;
          gap: 22px;
        }
        .cb-hero-text {
          order: -1;
        }
        .cb-hero-subtitle {
          margin-left: auto;
          margin-right: auto;
        }
        .cb-hero-details {
          border-right: none;
          padding-right: 0;
        }
        .cb-hero-years {
          text-align: center;
        }
        .cb-hero-cta {
          justify-content: center;
        }
        .cb-hero-visual {
          padding-top: 44px;
        }
        .cb-portrait-circle {
          width: 300px;
          height: 300px;
        }
        .cb-about-flow {
          gap: 22px;
        }
        .cb-about-row-first,
        .cb-about-row-second {
          grid-template-columns: 1fr;
          margin-top: 0;
          gap: 0;
        }
        .cb-about-photo-slot {
          display: none;
        }
        .cb-gallery {
          grid-template-columns: repeat(2, 1fr);
        }
        .cb-candle-wall {
          grid-template-columns: repeat(2, 1fr);
        }
      }

      @media (max-width: 768px) {
        .cb-nav-inner {
          height: 52px;
        }
        .cb-toggler {
          display: flex;
        }
        .cb-nav-links {
          position: fixed;
          top: 52px;
          right: 0;
          left: 0;
          margin: 0;
          background: var(--cb-bg-deep);
          border-bottom: 1px solid var(--cb-border);
          box-shadow: 0 14px 32px rgba(0, 0, 0, 0.55);
          flex-direction: column;
          padding: 20px;
          gap: 16px;
          transform: translateY(-130%);
          opacity: 0;
          pointer-events: none;
          transition: all 0.25s ease;
        }
        .cb-nav-links.open {
          transform: translateY(0);
          opacity: 1;
          pointer-events: auto;
        }
        .cb-hero {
          padding: 68px 0 38px;
        }
        .cb-hero-title {
          font-size: 2rem;
          margin-bottom: 8px;
        }
        .cb-hero-subtitle {
          font-size: 1rem;
          line-height: 1.48;
          margin-bottom: 10px;
        }
        .cb-hero-years {
          font-size: 1.08rem;
        }
        .cb-hero-tagline {
          font-size: 0.96rem;
        }
        .cb-hero-cta {
          margin-top: 12px;
        }
        .cb-hero-candle-btn {
          padding: 7px 18px;
          font-size: 0.9rem;
        }
        .cb-container {
          padding: 0 18px;
        }
        .cb-portrait-circle {
          width: 288px;
          height: 288px;
        }
        .cb-section,
        .cb-beta-anchor {
          padding: 56px 0;
          scroll-margin-top: 54px;
        }
        .cb-beta-anchor {
          padding: 0;
        }
        .cb-beta-toggle {
          font-size: 0.72rem;
          padding: 4px 9px;
        }
        .cb-parchment-card {
          padding: 40px 26px;
        }
        .cb-parchment-card p {
          font-size: 1.04rem;
          line-height: 1.78;
        }
        .cb-video-wrap {
          padding: 8px;
          border-radius: 14px;
        }
        .cb-story-sheet {
          padding: 96px 30px 96px;
        }
        .cb-story-body p {
          font-size: 1.03rem;
          line-height: 1.78;
          margin-bottom: 18px;
        }
        .cb-medal-callout {
          flex-direction: column;
          text-align: center;
          border-right: none;
          border-top: 2px solid var(--cb-amber);
          padding: 18px 20px;
          margin-top: 26px;
        }
        .cb-medal-callout p {
          font-size: 1.05rem;
          line-height: 1.6;
        }
        .cb-form-card {
          padding: 22px 18px;
        }
        .cb-candle-wall {
          grid-template-columns: 1fr;
        }
        .cb-footer {
          padding: 28px 0 calc(28px + env(safe-area-inset-bottom));
        }
        .cb-lb-wrap img {
          max-width: 92vw;
          max-height: 74vh;
        }
        .cb-lb-close {
          top: max(16px, env(safe-area-inset-top));
          left: 16px;
          width: 40px;
          height: 40px;
        }
        .cb-lb-arrow {
          width: 40px;
          height: 40px;
          font-size: 1.15rem;
        }
        .cb-lb-prev {
          right: 10px;
        }
        .cb-lb-next {
          left: 10px;
        }
        .cb-lb-count {
          bottom: max(16px, env(safe-area-inset-bottom));
        }
      }
    `,
  ],
})
export class DesignCombinedComponent implements OnInit, OnDestroy {
  readonly content = MEMORIAL_CONTENT;
  isScrolled = false;
  menuOpen = false;
  showAllPhotos = false;
  lightboxIndex: number | null = null;

  candles: Candle[] = [];
  currentPage = 0;
  readonly pageSize = 6;
  expanded: Record<string, boolean> = {};

  formName = "";
  formMessage = "";
  submitting = false;
  submitted = false;

  isBetaMode = false;
  private readonly betaStorageKey = "gadi_beta_battle_v1";
  private sub?: Subscription;

  constructor(
    private candleService: MemorialCandleService,
    @Inject(PLATFORM_ID) private platformId: object
  ) {
    afterNextRender(() => {
      this.initBetaMode();
    });
  }

  ngOnInit(): void {
    this.sub = this.candleService.candles$.subscribe((list) => {
      this.candles = list;
    });
    if (isPlatformBrowser(this.platformId) && !detectTvMode().active) {
      this.candleService.ensureLoaded();
    }
  }

  private initBetaMode(): void {
    try {
      const params = new URLSearchParams(window.location.search);
      const betaParam = params.get("beta");
      if (betaParam === "1") {
        this.isBetaMode = true;
        localStorage.setItem(this.betaStorageKey, "1");
        return;
      }
      if (betaParam === "0") {
        this.isBetaMode = false;
        localStorage.removeItem(this.betaStorageKey);
        return;
      }
      this.isBetaMode = localStorage.getItem(this.betaStorageKey) === "1";
    } catch {
      this.isBetaMode = false;
    }
  }

  toggleBetaMode(): void {
    this.isBetaMode = !this.isBetaMode;
    this.menuOpen = false;
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      if (this.isBetaMode) {
        localStorage.setItem(this.betaStorageKey, "1");
      } else {
        localStorage.removeItem(this.betaStorageKey);
      }
      const url = new URL(window.location.href);
      if (this.isBetaMode) {
        url.searchParams.set("beta", "1");
      } else {
        url.searchParams.delete("beta");
      }
      window.history.replaceState({}, "", url.toString());
    } catch {
      // ignore storage or history restrictions
    }
    if (this.isBetaMode) {
      setTimeout(() => {
        document.getElementById("cb-battle-story")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 40);
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = "";
    }
  }

  get visiblePhotos() {
    return this.showAllPhotos ? this.content.photos : this.content.photos.slice(0, 8);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.candles.length / this.pageSize));
  }

  get pagedCandles(): Candle[] {
    const start = this.currentPage * this.pageSize;
    return this.candles.slice(start, start + this.pageSize);
  }

  @HostListener("window:scroll")
  onScroll(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.isScrolled = window.scrollY > 24;
  }

  @HostListener("window:keydown", ["$event"])
  onKeydown(event: KeyboardEvent): void {
    if (this.lightboxIndex === null) return;
    if (event.key === "Escape") this.closeLightbox();
    if (event.key === "ArrowLeft") this.nextPhoto();
    if (event.key === "ArrowRight") this.prevPhoto();
  }

  scrollTo(event: Event, id: string): void {
    event.preventDefault();
    this.menuOpen = false;
    if (!isPlatformBrowser(this.platformId)) return;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  openLightbox(index: number): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.lightboxIndex = index;
    document.body.style.overflow = "hidden";
  }

  closeLightbox(): void {
    this.lightboxIndex = null;
    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = "";
    }
  }

  nextPhoto(): void {
    if (this.lightboxIndex === null) return;
    this.lightboxIndex = (this.lightboxIndex + 1) % this.content.photos.length;
  }

  prevPhoto(): void {
    if (this.lightboxIndex === null) return;
    this.lightboxIndex =
      (this.lightboxIndex - 1 + this.content.photos.length) % this.content.photos.length;
  }

  pageKey(i: number): string {
    return `${this.currentPage}-${i}`;
  }

  isLong(msg?: string): boolean {
    return Boolean(msg && msg.length > 130);
  }

  getMsg(msg: string, i: number): string {
    if (!this.isLong(msg) || this.expanded[this.pageKey(i)]) return msg;
    return msg.slice(0, 130) + "...";
  }

  toggleExpand(i: number): void {
    const k = this.pageKey(i);
    this.expanded[k] = !this.expanded[k];
  }

  prevPage(): void {
    if (this.currentPage > 0) this.currentPage--;
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) this.currentPage++;
  }

  async submitCandle(): Promise<void> {
    if (!this.formName.trim() || this.submitting) return;
    this.submitting = true;
    const ok = await this.candleService.lightCandle(this.formName, this.formMessage);
    this.submitting = false;
    if (ok) {
      this.submitted = true;
      this.formName = "";
      this.formMessage = "";
      this.currentPage = 0;
    }
  }
}
