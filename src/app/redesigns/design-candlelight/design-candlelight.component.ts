import { Component, HostListener, OnDestroy, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";
import { Subscription } from "rxjs";
import { MEMORIAL_CONTENT } from "../memorial-content.data";
import { MemorialCandleService } from "../memorial-candle.service";
import { Candle } from "../../interfaces/candle.interface";

@Component({
  selector: "app-design-candlelight",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="cl-root" dir="rtl">
      <!-- Navigation -->
      <header class="cl-header" [class.scrolled]="isScrolled">
        <div class="cl-container cl-nav-inner">
          <a href="#cl-top" class="cl-brand" (click)="scrollTo($event, 'cl-top')">
            <span class="cl-nav-flame" aria-hidden="true"></span>
            <span>{{ content.fullName }}</span>
          </a>

          <nav class="cl-nav" [class.open]="menuOpen" aria-label="ניווט ראשי">
            <a href="#cl-about" (click)="scrollTo($event, 'cl-about')">על גדי</a>
            <a href="#cl-gallery" (click)="scrollTo($event, 'cl-gallery')">גלריה</a>
            <a href="#cl-video" (click)="scrollTo($event, 'cl-video')">סרטון</a>
            <a href="#cl-battle" (click)="scrollTo($event, 'cl-battle')">סיפור הגבורה</a>
            <a href="#cl-candles" class="cl-nav-candle" (click)="scrollTo($event, 'cl-candles')">הדלקת נר</a>
            <a
              [href]="content.facebookGroupUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="cl-fb"
              aria-label="קבוצת הפייסבוק לזכרו"
            >
              <i class="fab fa-facebook-f"></i>
            </a>
          </nav>

          <button
            type="button"
            class="cl-burger"
            (click)="menuOpen = !menuOpen"
            [attr.aria-expanded]="menuOpen"
            aria-label="תפריט"
          >
            <span></span><span></span><span></span>
          </button>
        </div>
      </header>

      <!-- Atmospheric Hero -->
      <section id="cl-top" class="cl-hero">
        <div class="cl-ambient-glow" aria-hidden="true"></div>
        <div class="cl-container cl-hero-center">
          <div class="cl-portrait-halo">
            <div class="cl-halo-light" aria-hidden="true"></div>
            <img [src]="content.heroCutoutImage" [alt]="content.fullName" class="cl-portrait" />
          </div>

          <p class="cl-epitaph">לזכרו ולכבודו של גיבור ישראל</p>
          <h1 class="cl-hero-title">{{ content.fullName }}</h1>
          <div class="cl-hero-dates">
            <span>{{ content.years }}</span>
            <span class="cl-sep">·</span>
            <span>{{ content.heroTagline }}</span>
          </div>
          <p class="cl-hero-sub">{{ content.heroSubtitle }}</p>

          <div class="cl-hero-cta">
            <a href="#cl-candles" class="cl-btn-amber" (click)="scrollTo($event, 'cl-candles')">
              הדלקת נר זיכרון
            </a>
            <a href="#cl-about" class="cl-btn-ghost" (click)="scrollTo($event, 'cl-about')">
              הכירו את גדי
            </a>
          </div>
        </div>
      </section>

      <!-- About -->
      <section id="cl-about" class="cl-section">
        <div class="cl-container">
          <div class="cl-head">
            <span class="cl-label">סיפור חייו</span>
            <h2>על גדי</h2>
          </div>

          <div class="cl-about-grid">
            <div class="cl-about-card">
              <div class="cl-card-rule"></div>
              <p>{{ content.aboutParagraphs[0] }}</p>
            </div>
            <div class="cl-about-card">
              <div class="cl-card-rule"></div>
              <p>{{ content.aboutParagraphs[1] }}</p>
            </div>
          </div>

          <div class="cl-meta-strip">
            <div class="cl-meta-cell" *ngFor="let item of content.highlights">
              <span class="cl-meta-k">{{ item.label }}</span>
              <span class="cl-meta-v">{{ item.value }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Gallery -->
      <section id="cl-gallery" class="cl-section cl-section-deep">
        <div class="cl-container">
          <div class="cl-head">
            <span class="cl-label">אלבום זיכרון</span>
            <h2>גלריית תמונות</h2>
          </div>

          <div class="cl-gallery">
            <button
              type="button"
              class="cl-photo"
              *ngFor="let photo of visiblePhotos; let idx = index"
              (click)="openLightbox(idx)"
              [attr.aria-label]="'פתח ' + photo.alt"
            >
              <img [src]="photo.src" [alt]="photo.alt" loading="lazy" />
              <span class="cl-photo-shine"></span>
            </button>
          </div>

          <div class="cl-center-action" *ngIf="content.photos.length > 8">
            <button type="button" class="cl-btn-ghost" (click)="showAllPhotos = !showAllPhotos">
              {{ showAllPhotos ? "הצג פחות תמונות" : "לכל התמונות (" + content.photos.length + ")" }}
            </button>
          </div>
        </div>
      </section>

      <!-- Video Theater -->
      <section id="cl-video" class="cl-section">
        <div class="cl-container">
          <div class="cl-head">
            <span class="cl-label">הקרנה מיוחדת</span>
            <h2>סרטון הנצחה</h2>
          </div>

          <div class="cl-theater">
            <div class="cl-theater-ratio">
              <iframe
                [src]="safeVimeoUrl"
                [title]="content.vimeoTitle"
                frameborder="0"
                allow="autoplay; fullscreen; picture-in-picture; clipboard-write"
                allowfullscreen
              ></iframe>
            </div>
          </div>
        </div>
      </section>

      <!-- Heroism Story -->
      <section id="cl-battle" class="cl-section cl-section-deep">
        <div class="cl-container">
          <div class="cl-head">
            <span class="cl-label">ציר המתפללים, חברון · 2002</span>
            <h2>סיפור הגבורה</h2>
          </div>

          <div class="cl-story-spine">
            <article class="cl-story-node" *ngFor="let ch of content.battleChapters">
              <div class="cl-node-dot" aria-hidden="true"></div>
              <div class="cl-node-card">
                <div class="cl-node-head">
                  <span class="cl-node-step">{{ ch.step }}</span>
                  <h3>{{ ch.title }}</h3>
                </div>
                <p>{{ ch.text }}</p>
              </div>
            </article>
          </div>

          <div class="cl-medal-box">
            <div class="cl-medal-icon" aria-hidden="true"><i class="fas fa-award"></i></div>
            <div>
              <span class="cl-medal-label">עיטור האומץ</span>
              <p>{{ content.medalCitation }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Candle Sanctuary -->
      <section id="cl-candles" class="cl-section cl-sanctuary">
        <div class="cl-container">
          <div class="cl-head">
            <span class="cl-label">אור של זיכרון</span>
            <h2>הדליקו נר זיכרון לגדי</h2>
            <p class="cl-count" *ngIf="candles.length > 0">
              {{ candles.length }} נרות דולקים לזכרו
            </p>
          </div>

          <div class="cl-form-card" *ngIf="!submitted">
            <form (ngSubmit)="submitCandle()" class="cl-form">
              <input
                type="text"
                name="clName"
                [(ngModel)]="formName"
                placeholder="שמך"
                required
              />
              <textarea
                name="clMsg"
                rows="3"
                [(ngModel)]="formMessage"
                placeholder="תרצו להוסיף כמה מילים לזכרו? (לא חובה)"
              ></textarea>
              <button type="submit" class="cl-btn-amber" [disabled]="submitting || !formName.trim()">
                {{ submitting ? "מדליק נר..." : "הדלקת נר" }}
              </button>
            </form>
          </div>

          <div class="cl-thanks" *ngIf="submitted">
            <div class="cl-living-candle cl-living-candle-lg" aria-hidden="true">
              <span class="cl-aura"></span>
              <span class="cl-fl"></span>
              <span class="cl-stick"></span>
            </div>
            <h3>תודה שהקדשת רגע להדליק נר ולהוסיף אור</h3>
            <button type="button" class="cl-btn-ghost" (click)="submitted = false">הדלקת נר נוסף</button>
          </div>

          <div class="cl-candle-wall" *ngIf="pagedCandles.length > 0">
            <article class="cl-lit-card" *ngFor="let candle of pagedCandles; let i = index">
              <div class="cl-living-candle" aria-hidden="true">
                <span class="cl-aura"></span>
                <span class="cl-fl"></span>
                <span class="cl-stick"></span>
              </div>
              <h4>{{ candle.submitterName || "אורח/ת" }}</h4>
              <time>{{ candle.lightingDate | date : "dd/MM/yyyy" }}</time>
              <p *ngIf="candle.message">{{ getMsg(candle.message, i) }}</p>
              <button
                type="button"
                class="cl-more"
                *ngIf="isLong(candle.message)"
                (click)="toggleExpand(i)"
              >
                {{ expanded[pageKey(i)] ? "הצג פחות" : "קרא עוד" }}
              </button>
            </article>
          </div>

          <div class="cl-pager" *ngIf="totalPages > 1">
            <button type="button" (click)="prevPage()" [disabled]="currentPage === 0">הקודם</button>
            <span>{{ currentPage + 1 }} / {{ totalPages }}</span>
            <button type="button" (click)="nextPage()" [disabled]="currentPage >= totalPages - 1">הבא</button>
          </div>
        </div>
      </section>

      <!-- Footer -->
      <footer class="cl-footer">
        <div class="cl-container">
          <p class="cl-footer-name">{{ content.fullName }} · {{ content.years }}</p>
          <p class="cl-footer-text">{{ content.footerText }}</p>
          <a [href]="content.facebookGroupUrl" target="_blank" rel="noopener noreferrer" class="cl-footer-link">
            <i class="fab fa-facebook-square"></i>
            <span>קבוצת ההנצחה בפייסבוק</span>
          </a>
        </div>
      </footer>

      <!-- Lightbox -->
      <div class="cl-lightbox" *ngIf="lightboxIndex !== null" (click)="closeLightbox()" role="dialog" aria-modal="true">
        <div class="cl-lb-wrap" (click)="$event.stopPropagation()">
          <button type="button" class="cl-lb-close" (click)="closeLightbox()" aria-label="סגור">×</button>
          <button type="button" class="cl-lb-arrow cl-lb-prev" (click)="prevPhoto()" aria-label="קודמת">&#8594;</button>
          <img [src]="content.photos[lightboxIndex].src" [alt]="content.photos[lightboxIndex].alt" />
          <button type="button" class="cl-lb-arrow cl-lb-next" (click)="nextPhoto()" aria-label="הבאה">&#8592;</button>
          <span class="cl-lb-count">{{ lightboxIndex + 1 }} / {{ content.photos.length }}</span>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .cl-root {
        --cl-bg: #0c1017;
        --cl-bg-deep: #090c11;
        --cl-surface: #141a24;
        --cl-surface-hi: #1a2230;
        --cl-amber: #e2a753;
        --cl-amber-soft: rgba(226, 167, 83, 0.22);
        --cl-text: #f1ece3;
        --cl-muted: #a6adb9;
        --cl-border: rgba(241, 236, 227, 0.1);
        font-family: "Assistant", "Heebo", sans-serif;
        background: var(--cl-bg);
        color: var(--cl-text);
        min-height: 100vh;
        text-align: right;
        line-height: 1.75;
      }

      .cl-container {
        width: 100%;
        max-width: 1160px;
        margin: 0 auto;
        padding: 0 24px;
      }

      /* Header */
      .cl-header {
        position: fixed;
        inset: 0 0 auto 0;
        z-index: 900;
        transition: all 0.3s ease;
        background: rgba(12, 16, 23, 0.65);
        backdrop-filter: blur(12px);
      }

      .cl-header.scrolled {
        background: rgba(12, 16, 23, 0.94);
        border-bottom: 1px solid var(--cl-border);
      }

      .cl-nav-inner {
        height: 72px;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .cl-brand {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        text-decoration: none;
        color: var(--cl-text);
        font-family: "Frank Ruhl Libre", serif;
        font-size: 1.25rem;
        font-weight: 700;
      }

      .cl-nav-flame {
        width: 8px;
        height: 14px;
        border-radius: 50% 50% 35% 35%;
        background: radial-gradient(circle at 50% 70%, #fff7d6, #e2a753 60%, #c26a19);
        box-shadow: 0 0 12px rgba(226, 167, 83, 0.8);
      }

      .cl-nav {
        display: flex;
        align-items: center;
        gap: 24px;
      }

      .cl-nav a {
        text-decoration: none;
        color: var(--cl-muted);
        font-size: 0.98rem;
        font-weight: 500;
        transition: color 0.2s ease;
      }

      .cl-nav a:hover {
        color: var(--cl-text);
      }

      .cl-nav a.cl-nav-candle {
        color: #0c1017;
        background: var(--cl-amber);
        padding: 7px 18px;
        border-radius: 999px;
        font-weight: 600;
      }

      .cl-nav a.cl-nav-candle:hover {
        background: #efc079;
      }

      .cl-burger {
        display: none;
        background: none;
        border: 1px solid var(--cl-border);
        border-radius: 8px;
        width: 40px;
        height: 40px;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;
        cursor: pointer;
      }

      .cl-burger span {
        width: 18px;
        height: 2px;
        background: var(--cl-text);
      }

      /* Hero */
      .cl-hero {
        position: relative;
        padding: 124px 0 84px;
        overflow: hidden;
      }

      .cl-ambient-glow {
        position: absolute;
        top: -80px;
        left: 50%;
        transform: translateX(-50%);
        width: 680px;
        height: 520px;
        background: radial-gradient(circle, rgba(226, 167, 83, 0.16) 0%, rgba(226, 167, 83, 0.03) 45%, transparent 72%);
        pointer-events: none;
      }

      .cl-hero-center {
        position: relative;
        text-align: center;
        max-width: 780px;
      }

      .cl-portrait-halo {
        position: relative;
        width: 240px;
        height: 240px;
        margin: 0 auto 28px;
        border-radius: 50%;
        background: linear-gradient(180deg, #1d2534 0%, #111722 100%);
        border: 1px solid rgba(226, 167, 83, 0.35);
        display: flex;
        align-items: flex-end;
        justify-content: center;
        overflow: hidden;
        box-shadow: 0 0 60px rgba(226, 167, 83, 0.16);
      }

      .cl-halo-light {
        position: absolute;
        inset: 0;
        background: radial-gradient(circle at 50% 35%, rgba(226, 167, 83, 0.22), transparent 68%);
      }

      .cl-portrait {
        position: relative;
        width: 86%;
        height: 92%;
        object-fit: contain;
        object-position: bottom center;
      }

      .cl-epitaph {
        color: var(--cl-amber);
        font-size: 0.95rem;
        letter-spacing: 0.08em;
        margin: 0 0 10px;
      }

      .cl-hero-title {
        font-family: "Frank Ruhl Libre", serif;
        font-size: clamp(2.8rem, 6vw, 4.6rem);
        font-weight: 700;
        margin: 0 0 12px;
        line-height: 1.1;
        color: #f8f4ec;
      }

      .cl-hero-dates {
        display: inline-flex;
        align-items: center;
        gap: 12px;
        font-size: 1.1rem;
        color: var(--cl-muted);
        margin-bottom: 22px;
      }

      .cl-sep {
        color: var(--cl-amber);
      }

      .cl-hero-sub {
        font-size: 1.18rem;
        line-height: 1.85;
        color: #c9cfd9;
        margin: 0 auto 34px;
        max-width: 640px;
      }

      .cl-hero-cta {
        display: flex;
        justify-content: center;
        flex-wrap: wrap;
        gap: 14px;
      }

      .cl-btn-amber {
        background: var(--cl-amber);
        color: #0c1017;
        border: 1px solid var(--cl-amber);
        border-radius: 999px;
        padding: 12px 30px;
        font-size: 1rem;
        font-weight: 700;
        text-decoration: none;
        cursor: pointer;
        transition: all 0.25s ease;
      }

      .cl-btn-amber:hover:not(:disabled) {
        background: #f0be74;
        transform: translateY(-2px);
        box-shadow: 0 10px 28px rgba(226, 167, 83, 0.28);
      }

      .cl-btn-amber:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .cl-btn-ghost {
        background: transparent;
        color: var(--cl-text);
        border: 1px solid var(--cl-border);
        border-radius: 999px;
        padding: 12px 28px;
        font-size: 1rem;
        font-weight: 500;
        text-decoration: none;
        cursor: pointer;
        transition: all 0.25s ease;
      }

      .cl-btn-ghost:hover {
        border-color: var(--cl-amber);
        color: var(--cl-amber);
      }

      /* Sections */
      .cl-section {
        padding: 86px 0;
      }

      .cl-section-deep {
        background: var(--cl-bg-deep);
        border-top: 1px solid var(--cl-border);
        border-bottom: 1px solid var(--cl-border);
      }

      .cl-head {
        text-align: center;
        margin-bottom: 46px;
      }

      .cl-label {
        display: block;
        color: var(--cl-amber);
        font-size: 0.88rem;
        letter-spacing: 0.08em;
        margin-bottom: 6px;
      }

      .cl-head h2 {
        font-family: "Frank Ruhl Libre", serif;
        font-size: clamp(2rem, 3.8vw, 2.9rem);
        margin: 0;
        color: #f8f4ec;
      }

      .cl-count {
        color: var(--cl-muted);
        margin: 10px 0 0;
      }

      /* About */
      .cl-about-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 24px;
      }

      .cl-about-card {
        background: var(--cl-surface);
        border: 1px solid var(--cl-border);
        border-radius: 16px;
        padding: 36px;
      }

      .cl-card-rule {
        width: 40px;
        height: 2px;
        background: var(--cl-amber);
        margin-bottom: 18px;
      }

      .cl-about-card p {
        margin: 0;
        font-size: 1.12rem;
        line-height: 1.9;
        color: #d6dce5;
      }

      .cl-meta-strip {
        margin-top: 28px;
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 16px;
      }

      .cl-meta-cell {
        background: rgba(255, 255, 255, 0.025);
        border: 1px solid var(--cl-border);
        border-radius: 12px;
        padding: 18px 20px;
        text-align: center;
      }

      .cl-meta-k {
        display: block;
        font-size: 0.82rem;
        color: var(--cl-muted);
        margin-bottom: 4px;
      }

      .cl-meta-v {
        font-family: "Frank Ruhl Libre", serif;
        font-size: 1.2rem;
        color: var(--cl-amber);
        font-weight: 700;
      }

      /* Gallery */
      .cl-gallery {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 16px;
      }

      .cl-photo {
        position: relative;
        padding: 0;
        border: 1px solid var(--cl-border);
        border-radius: 12px;
        overflow: hidden;
        background: var(--cl-surface);
        aspect-ratio: 4 / 3;
        cursor: pointer;
      }

      .cl-photo img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        filter: brightness(0.92);
        transition: transform 0.45s ease, filter 0.3s ease;
      }

      .cl-photo:hover img {
        transform: scale(1.06);
        filter: brightness(1.03);
      }

      .cl-center-action {
        text-align: center;
        margin-top: 32px;
      }

      /* Theater */
      .cl-theater {
        max-width: 920px;
        margin: 0 auto;
        padding: 12px;
        border-radius: 18px;
        background: var(--cl-surface);
        border: 1px solid rgba(226, 167, 83, 0.2);
        box-shadow: 0 28px 70px rgba(0, 0, 0, 0.55);
      }

      .cl-theater-ratio {
        position: relative;
        padding-top: 66.67%;
        border-radius: 10px;
        overflow: hidden;
        background: #000;
      }

      .cl-theater-ratio iframe {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
      }

      /* Battle Spine */
      .cl-story-spine {
        max-width: 840px;
        margin: 0 auto;
        position: relative;
        padding-right: 28px;
        border-right: 1px solid rgba(226, 167, 83, 0.28);
        display: flex;
        flex-direction: column;
        gap: 24px;
      }

      .cl-story-node {
        position: relative;
      }

      .cl-node-dot {
        position: absolute;
        right: -34px;
        top: 26px;
        width: 11px;
        height: 11px;
        border-radius: 50%;
        background: var(--cl-amber);
        box-shadow: 0 0 12px rgba(226, 167, 83, 0.7);
      }

      .cl-node-card {
        background: var(--cl-surface);
        border: 1px solid var(--cl-border);
        border-radius: 14px;
        padding: 26px 28px;
      }

      .cl-node-head {
        display: flex;
        align-items: baseline;
        gap: 12px;
        margin-bottom: 10px;
      }

      .cl-node-step {
        font-family: "Frank Ruhl Libre", serif;
        color: var(--cl-amber);
        font-size: 1rem;
      }

      .cl-node-head h3 {
        font-family: "Frank Ruhl Libre", serif;
        font-size: 1.38rem;
        margin: 0;
        color: #f8f4ec;
      }

      .cl-node-card p {
        margin: 0;
        color: #ccd3de;
        font-size: 1.06rem;
        line-height: 1.88;
      }

      .cl-medal-box {
        max-width: 840px;
        margin: 36px auto 0;
        background: linear-gradient(135deg, rgba(226, 167, 83, 0.14), rgba(20, 26, 36, 0.95));
        border: 1px solid rgba(226, 167, 83, 0.32);
        border-radius: 16px;
        padding: 28px 32px;
        display: flex;
        align-items: center;
        gap: 20px;
      }

      .cl-medal-icon {
        width: 52px;
        height: 52px;
        border-radius: 50%;
        background: rgba(226, 167, 83, 0.16);
        color: var(--cl-amber);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.4rem;
        flex-shrink: 0;
      }

      .cl-medal-label {
        display: block;
        color: var(--cl-amber);
        font-weight: 700;
        margin-bottom: 4px;
      }

      .cl-medal-box p {
        margin: 0;
        font-family: "Frank Ruhl Libre", serif;
        font-size: 1.25rem;
        line-height: 1.65;
        color: #f8f4ec;
      }

      /* Candle Sanctuary */
      .cl-sanctuary {
        background: radial-gradient(circle at 50% 0%, rgba(226, 167, 83, 0.08), transparent 55%), var(--cl-bg);
      }

      .cl-form-card {
        max-width: 500px;
        margin: 0 auto 48px;
        background: var(--cl-surface);
        border: 1px solid var(--cl-border);
        border-radius: 16px;
        padding: 28px;
      }

      .cl-form {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .cl-form input,
      .cl-form textarea {
        width: 100%;
        background: #0d121a;
        border: 1px solid var(--cl-border);
        border-radius: 10px;
        padding: 12px 14px;
        color: var(--cl-text);
        font-family: inherit;
        font-size: 1rem;
      }

      .cl-form input:focus,
      .cl-form textarea:focus {
        outline: none;
        border-color: var(--cl-amber);
      }

      .cl-thanks {
        max-width: 460px;
        margin: 0 auto 44px;
        text-align: center;
        background: var(--cl-surface);
        border: 1px solid var(--cl-amber-soft);
        border-radius: 16px;
        padding: 34px 24px;
      }

      .cl-thanks h3 {
        font-family: "Frank Ruhl Libre", serif;
        margin: 16px 0 18px;
      }

      .cl-candle-wall {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 20px;
      }

      .cl-lit-card {
        background: linear-gradient(180deg, rgba(226, 167, 83, 0.06) 0%, var(--cl-surface) 48%);
        border: 1px solid var(--cl-border);
        border-radius: 16px;
        padding: 26px 22px;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
      }

      .cl-living-candle {
        position: relative;
        width: 44px;
        height: 58px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-end;
        margin-bottom: 14px;
      }

      .cl-living-candle-lg {
        margin: 0 auto;
        transform: scale(1.2);
      }

      .cl-aura {
        position: absolute;
        top: -4px;
        width: 46px;
        height: 46px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(226, 167, 83, 0.42) 0%, transparent 70%);
        animation: clPulse 2.4s ease-in-out infinite alternate;
      }

      .cl-fl {
        position: relative;
        width: 10px;
        height: 20px;
        border-radius: 50% 50% 35% 35%;
        background: radial-gradient(circle at 50% 72%, #fffce8 0%, #f7be59 55%, #d67617 100%);
        margin-bottom: 3px;
        animation: clFlicker 1.3s ease-in-out infinite alternate;
      }

      .cl-stick {
        width: 16px;
        height: 26px;
        border-radius: 3px 3px 4px 4px;
        background: linear-gradient(90deg, #b8b2a6 0%, #f2ece1 50%, #9b9588 100%);
      }

      @keyframes clFlicker {
        0% {
          transform: scale(0.96, 1.02) rotate(-2deg);
        }
        100% {
          transform: scale(1.06, 0.96) rotate(2deg);
        }
      }

      @keyframes clPulse {
        0% {
          opacity: 0.65;
          transform: scale(0.94);
        }
        100% {
          opacity: 1;
          transform: scale(1.08);
        }
      }

      .cl-lit-card h4 {
        margin: 0 0 2px;
        font-size: 1.08rem;
        color: #f8f4ec;
      }

      .cl-lit-card time {
        font-size: 0.82rem;
        color: var(--cl-amber);
        margin-bottom: 10px;
      }

      .cl-lit-card p {
        margin: 0;
        font-size: 0.96rem;
        color: #c5ccd8;
        line-height: 1.65;
        white-space: pre-line;
      }

      .cl-more {
        margin-top: 8px;
        background: none;
        border: none;
        color: var(--cl-amber);
        font-size: 0.88rem;
        cursor: pointer;
      }

      .cl-pager {
        margin-top: 34px;
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 16px;
      }

      .cl-pager button {
        background: var(--cl-surface);
        border: 1px solid var(--cl-border);
        color: var(--cl-text);
        border-radius: 999px;
        padding: 8px 20px;
        cursor: pointer;
      }

      .cl-pager button:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }

      /* Footer */
      .cl-footer {
        background: #070a0f;
        border-top: 1px solid var(--cl-border);
        padding: 40px 0;
        text-align: center;
      }

      .cl-footer-name {
        font-family: "Frank Ruhl Libre", serif;
        font-size: 1.3rem;
        margin: 0 0 6px;
      }

      .cl-footer-text {
        color: var(--cl-muted);
        margin: 0 0 14px;
      }

      .cl-footer-link {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: var(--cl-amber);
        text-decoration: none;
      }

      /* Lightbox */
      .cl-lightbox {
        position: fixed;
        inset: 0;
        z-index: 1200;
        background: rgba(5, 7, 11, 0.94);
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .cl-lb-wrap {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .cl-lb-wrap img {
        max-width: 84vw;
        max-height: 82vh;
        object-fit: contain;
        border-radius: 8px;
      }

      .cl-lb-close {
        position: fixed;
        top: 22px;
        left: 24px;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        border: 1px solid var(--cl-border);
        background: rgba(20, 26, 36, 0.8);
        color: #fff;
        font-size: 1.6rem;
        cursor: pointer;
      }

      .cl-lb-arrow {
        position: fixed;
        top: 50%;
        transform: translateY(-50%);
        width: 46px;
        height: 46px;
        border-radius: 50%;
        border: 1px solid var(--cl-border);
        background: rgba(20, 26, 36, 0.8);
        color: #fff;
        font-size: 1.3rem;
        cursor: pointer;
      }

      .cl-lb-prev {
        right: 18px;
      }

      .cl-lb-next {
        left: 18px;
      }

      .cl-lb-count {
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        color: var(--cl-muted);
        font-size: 0.9rem;
      }

      @media (max-width: 960px) {
        .cl-about-grid {
          grid-template-columns: 1fr;
        }
        .cl-meta-strip {
          grid-template-columns: repeat(2, 1fr);
        }
        .cl-gallery {
          grid-template-columns: repeat(2, 1fr);
        }
        .cl-candle-wall {
          grid-template-columns: repeat(2, 1fr);
        }
      }

      @media (max-width: 768px) {
        .cl-burger {
          display: flex;
        }
        .cl-nav {
          position: fixed;
          top: 72px;
          right: 0;
          left: 0;
          background: #10151f;
          border-bottom: 1px solid var(--cl-border);
          flex-direction: column;
          padding: 20px;
          gap: 16px;
          transform: translateY(-130%);
          opacity: 0;
          pointer-events: none;
          transition: all 0.25s ease;
        }
        .cl-nav.open {
          transform: translateY(0);
          opacity: 1;
          pointer-events: auto;
        }
        .cl-section {
          padding: 64px 0;
        }
        .cl-medal-box {
          flex-direction: column;
          text-align: center;
        }
        .cl-candle-wall {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class DesignCandlelightComponent implements OnInit, OnDestroy {
  readonly content = MEMORIAL_CONTENT;
  safeVimeoUrl: SafeResourceUrl;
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

  private sub?: Subscription;

  constructor(private sanitizer: DomSanitizer, private candleService: MemorialCandleService) {
    this.safeVimeoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.content.vimeoEmbedUrl);
  }

  ngOnInit(): void {
    this.sub = this.candleService.candles$.subscribe((list) => {
      this.candles = list;
    });
    this.candleService.ensureLoaded();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    document.body.style.overflow = "";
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
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  openLightbox(index: number): void {
    this.lightboxIndex = index;
    document.body.style.overflow = "hidden";
  }

  closeLightbox(): void {
    this.lightboxIndex = null;
    document.body.style.overflow = "";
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
