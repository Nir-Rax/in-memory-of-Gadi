import { Component, HostListener, OnDestroy, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";
import { Subscription } from "rxjs";
import { MEMORIAL_CONTENT } from "../memorial-content.data";
import { MemorialCandleService } from "../memorial-candle.service";
import { Candle } from "../../interfaces/candle.interface";

@Component({
  selector: "app-design-heritage",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="hr-root" dir="rtl">
      <!-- Top Bar -->
      <header class="hr-header" [class.elevated]="isScrolled">
        <div class="hr-container hr-nav-row">
          <a href="#hr-top" class="hr-logo" (click)="scrollTo($event, 'hr-top')">
            <span class="hr-logo-bar" aria-hidden="true"></span>
            <span class="hr-logo-title">גדי רחמים הי״ד</span>
            <span class="hr-logo-years">1983–2002</span>
          </a>

          <nav class="hr-nav" [class.open]="menuOpen" aria-label="ניווט ראשי">
            <a href="#hr-about" (click)="scrollTo($event, 'hr-about')">על גדי</a>
            <a href="#hr-gallery" (click)="scrollTo($event, 'hr-gallery')">גלריה</a>
            <a href="#hr-video" (click)="scrollTo($event, 'hr-video')">סרטון הנצחה</a>
            <a href="#hr-battle" (click)="scrollTo($event, 'hr-battle')">סיפור הגבורה</a>
            <a href="#hr-candles" class="hr-nav-btn" (click)="scrollTo($event, 'hr-candles')">הדלקת נר</a>
            <a
              [href]="content.facebookGroupUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="hr-social"
              aria-label="קבוצת הפייסבוק"
            >
              <i class="fab fa-facebook-f"></i>
            </a>
          </nav>

          <button
            type="button"
            class="hr-burger"
            (click)="menuOpen = !menuOpen"
            [attr.aria-expanded]="menuOpen"
            aria-label="פתח תפריט"
          >
            <span></span><span></span><span></span>
          </button>
        </div>
      </header>

      <!-- Architectural Split Hero -->
      <section id="hr-top" class="hr-hero">
        <div class="hr-container hr-hero-split">
          <div class="hr-hero-content">
            <div class="hr-service-line">
              <span class="hr-olive-rule"></span>
              <span>לוחם משמר הגבול · בעל עיטור האומץ</span>
            </div>

            <h1 class="hr-h1">{{ content.fullName }}</h1>
            <p class="hr-hero-desc">{{ content.heroSubtitle }}</p>

            <div class="hr-hero-meta-grid">
              <div class="hr-hero-stat" *ngFor="let item of content.highlights">
                <span class="hr-stat-k">{{ item.label }}</span>
                <span class="hr-stat-v">{{ item.value }}</span>
              </div>
            </div>

            <div class="hr-actions">
              <a href="#hr-candles" class="hr-btn-solid" (click)="scrollTo($event, 'hr-candles')">
                הדליקו נר לזכרו
              </a>
              <a href="#hr-battle" class="hr-btn-line" (click)="scrollTo($event, 'hr-battle')">
                קראו את סיפור הגבורה
              </a>
            </div>
          </div>

          <div class="hr-hero-media">
            <figure class="hr-portrait-card">
              <div class="hr-portrait-frame">
                <img [src]="content.heroFullPortrait" [alt]="content.fullName" />
              </div>
              <figcaption>
                <span>{{ content.heroTagline }}</span>
                <span class="hr-fig-year">{{ content.years }}</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <!-- About Editorial Section -->
      <section id="hr-about" class="hr-section hr-about">
        <div class="hr-container hr-editorial-grid">
          <div class="hr-side-heading">
            <span class="hr-section-num">01</span>
            <h2>על גדי</h2>
            <p class="hr-side-note">
              בן בכור, אח דואג, לוחם אמיץ וחבר אהוב — דמותו מלווה את משפחתו וחבריו בכל יום.
            </p>
          </div>

          <div class="hr-editorial-body">
            <p class="hr-drop-para">{{ content.aboutParagraphs[0] }}</p>
            <div class="hr-inline-rule"></div>
            <p>{{ content.aboutParagraphs[1] }}</p>
          </div>
        </div>
      </section>

      <!-- Gallery Mosaic -->
      <section id="hr-gallery" class="hr-section hr-surface-section">
        <div class="hr-container">
          <div class="hr-top-heading">
            <div>
              <span class="hr-section-num">02</span>
              <h2>גלריית תמונות</h2>
            </div>
            <span class="hr-photo-count">{{ content.photos.length }} תמונות באלבום</span>
          </div>

          <div class="hr-mosaic">
            <button
              type="button"
              class="hr-tile"
              *ngFor="let photo of visiblePhotos; let idx = index"
              (click)="openLightbox(idx)"
              [attr.aria-label]="'פתח ' + photo.alt"
            >
              <img [src]="photo.src" [alt]="photo.alt" loading="lazy" />
            </button>
          </div>

          <div class="hr-more-row" *ngIf="content.photos.length > 8">
            <button type="button" class="hr-btn-line" (click)="showAllPhotos = !showAllPhotos">
              {{ showAllPhotos ? "הצג פחות תמונות" : "הצג את כל התמונות (" + content.photos.length + ")" }}
            </button>
          </div>
        </div>
      </section>

      <!-- Memorial Film -->
      <section id="hr-video" class="hr-section">
        <div class="hr-container">
          <div class="hr-top-heading">
            <div>
              <span class="hr-section-num">03</span>
              <h2>סרטון הנצחה</h2>
            </div>
            <span class="hr-photo-count">לזכרו של גדי רחמים</span>
          </div>

          <div class="hr-video-shell">
            <div class="hr-video-box">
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

      <!-- Battle Story with Sticky Sidebar -->
      <section id="hr-battle" class="hr-section hr-battle-section">
        <div class="hr-container hr-battle-grid">
          <aside class="hr-battle-sidebar">
            <span class="hr-section-num">04</span>
            <h2>סיפור הגבורה</h2>

            <div class="hr-battle-facts">
              <div>
                <small>מיקום הקרב</small>
                <strong>ציר המתפללים, חברון</strong>
              </div>
              <div>
                <small>שנה</small>
                <strong>2002</strong>
              </div>
              <div>
                <small>נופלים בקרב</small>
                <strong>12 לוחמים ואנשי ביטחון</strong>
              </div>
            </div>

            <div class="hr-medal-card">
              <div class="hr-medal-head">
                <i class="fas fa-award"></i>
                <span>עיטור האומץ</span>
              </div>
              <p>{{ content.medalCitation }}</p>
            </div>
          </aside>

          <div class="hr-battle-chapters">
            <article class="hr-battle-item" *ngFor="let ch of content.battleChapters">
              <header>
                <span class="hr-ch-step">{{ ch.step }}</span>
                <h3>{{ ch.title }}</h3>
              </header>
              <p>{{ ch.text }}</p>
            </article>
          </div>
        </div>
      </section>

      <!-- Candles Section -->
      <section id="hr-candles" class="hr-section hr-candles-section">
        <div class="hr-container">
          <div class="hr-top-heading">
            <div>
              <span class="hr-section-num">05</span>
              <h2>הדליקו נר זיכרון לגדי</h2>
            </div>
            <span class="hr-photo-count" *ngIf="candles.length > 0">{{ candles.length }} נרות הודלקו</span>
          </div>

          <div class="hr-candles-layout">
            <!-- Form Panel -->
            <div class="hr-candle-composer">
              <ng-container *ngIf="!submitted; else hrDone">
                <h3>הוספת נר והקדשה</h3>
                <p class="hr-composer-sub">השאירו מילה חמה, זיכרון או מחשבה לזכרו של גדי.</p>
                <form (ngSubmit)="submitCandle()" class="hr-form">
                  <label>
                    <span>שמך</span>
                    <input type="text" name="hrName" [(ngModel)]="formName" placeholder="הקלד/י שם" required />
                  </label>
                  <label>
                    <span>הודעה אישית (לא חובה)</span>
                    <textarea
                      name="hrMsg"
                      rows="4"
                      [(ngModel)]="formMessage"
                      placeholder="תרצו להוסיף כמה מילים?"
                    ></textarea>
                  </label>
                  <button type="submit" class="hr-btn-solid hr-full" [disabled]="submitting || !formName.trim()">
                    {{ submitting ? "שומר..." : "הדלקת נר זיכרון" }}
                  </button>
                </form>
              </ng-container>

              <ng-template #hrDone>
                <div class="hr-done-state">
                  <div class="hr-candle-glyph hr-candle-glyph-lg" aria-hidden="true">
                    <span class="hr-f"></span>
                    <span class="hr-w"></span>
                  </div>
                  <h3>תודה שהקדשת רגע להדליק נר ולהוסיף אור</h3>
                  <button type="button" class="hr-btn-line" (click)="submitted = false">הדלקת נר נוסף</button>
                </div>
              </ng-template>
            </div>

            <!-- Candles Feed -->
            <div class="hr-candles-feed">
              <div class="hr-feed-grid" *ngIf="pagedCandles.length > 0">
                <article class="hr-candle-tile" *ngFor="let candle of pagedCandles; let i = index">
                  <div class="hr-tile-top">
                    <div class="hr-candle-glyph" aria-hidden="true">
                      <span class="hr-f"></span>
                      <span class="hr-w"></span>
                    </div>
                    <div>
                      <h4>{{ candle.submitterName || "אורח/ת" }}</h4>
                      <time>{{ candle.lightingDate | date : "dd/MM/yyyy" }}</time>
                    </div>
                  </div>
                  <p *ngIf="candle.message">{{ getMsg(candle.message, i) }}</p>
                  <button
                    type="button"
                    class="hr-expand"
                    *ngIf="isLong(candle.message)"
                    (click)="toggleExpand(i)"
                  >
                    {{ expanded[pageKey(i)] ? "הצג פחות" : "קרא עוד" }}
                  </button>
                </article>
              </div>

              <div class="hr-pager" *ngIf="totalPages > 1">
                <button type="button" (click)="prevPage()" [disabled]="currentPage === 0">הקודם</button>
                <span>עמוד {{ currentPage + 1 }} מתוך {{ totalPages }}</span>
                <button type="button" (click)="nextPage()" [disabled]="currentPage >= totalPages - 1">הבא</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Footer -->
      <footer class="hr-footer">
        <div class="hr-container hr-footer-row">
          <div>
            <strong>{{ content.fullName }}</strong>
            <span> · {{ content.footerText }}</span>
          </div>
          <a [href]="content.facebookGroupUrl" target="_blank" rel="noopener noreferrer">
            <i class="fab fa-facebook-square"></i>
            <span>קבוצת ההנצחה בפייסבוק</span>
          </a>
        </div>
      </footer>

      <!-- Lightbox -->
      <div class="hr-lightbox" *ngIf="lightboxIndex !== null" (click)="closeLightbox()" role="dialog" aria-modal="true">
        <div class="hr-lb-stage" (click)="$event.stopPropagation()">
          <button type="button" class="hr-lb-close" (click)="closeLightbox()" aria-label="סגור">×</button>
          <button type="button" class="hr-lb-btn hr-lb-prev" (click)="prevPhoto()" aria-label="קודמת">&#8594;</button>
          <img [src]="content.photos[lightboxIndex].src" [alt]="content.photos[lightboxIndex].alt" />
          <button type="button" class="hr-lb-btn hr-lb-next" (click)="nextPhoto()" aria-label="הבאה">&#8592;</button>
          <span class="hr-lb-index">{{ lightboxIndex + 1 }} / {{ content.photos.length }}</span>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .hr-root {
        --hr-bg: #f7f8f6;
        --hr-white: #ffffff;
        --hr-ink: #1a2421;
        --hr-muted: #52605b;
        --hr-olive: #354f42;
        --hr-blue: #23446a;
        --hr-brass: #b08d57;
        --hr-border: rgba(26, 36, 33, 0.11);
        font-family: "Heebo", "Segoe UI", sans-serif;
        background: var(--hr-bg);
        color: var(--hr-ink);
        min-height: 100vh;
        text-align: right;
        line-height: 1.75;
      }

      .hr-container {
        width: 100%;
        max-width: 1200px;
        margin: 0 auto;
        padding: 0 24px;
      }

      /* Header */
      .hr-header {
        position: fixed;
        inset: 0 0 auto 0;
        z-index: 900;
        background: rgba(247, 248, 246, 0.9);
        backdrop-filter: blur(12px);
        border-bottom: 1px solid var(--hr-border);
        transition: box-shadow 0.25s ease;
      }

      .hr-header.elevated {
        box-shadow: 0 8px 26px rgba(26, 36, 33, 0.07);
      }

      .hr-nav-row {
        height: 70px;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .hr-logo {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        text-decoration: none;
        color: var(--hr-ink);
      }

      .hr-logo-bar {
        width: 4px;
        height: 22px;
        background: var(--hr-olive);
        border-radius: 2px;
      }

      .hr-logo-title {
        font-weight: 700;
        font-size: 1.12rem;
      }

      .hr-logo-years {
        font-size: 0.85rem;
        color: var(--hr-muted);
        border-right: 1px solid var(--hr-border);
        padding-right: 10px;
        direction: ltr;
      }

      .hr-nav {
        display: flex;
        align-items: center;
        gap: 24px;
      }

      .hr-nav a {
        text-decoration: none;
        color: var(--hr-muted);
        font-size: 0.95rem;
        font-weight: 500;
        transition: color 0.2s ease;
      }

      .hr-nav a:hover {
        color: var(--hr-olive);
      }

      .hr-nav a.hr-nav-btn {
        background: var(--hr-olive);
        color: #fff;
        padding: 8px 18px;
        border-radius: 8px;
      }

      .hr-nav a.hr-nav-btn:hover {
        background: var(--hr-blue);
        color: #fff;
      }

      .hr-burger {
        display: none;
        width: 40px;
        height: 40px;
        border: 1px solid var(--hr-border);
        border-radius: 8px;
        background: var(--hr-white);
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;
        cursor: pointer;
      }

      .hr-burger span {
        width: 18px;
        height: 2px;
        background: var(--hr-ink);
      }

      /* Split Hero */
      .hr-hero {
        padding: 118px 0 80px;
        background: linear-gradient(180deg, #ffffff 0%, var(--hr-bg) 100%);
        border-bottom: 1px solid var(--hr-border);
      }

      .hr-hero-split {
        display: grid;
        grid-template-columns: 1.15fr 0.85fr;
        gap: 56px;
        align-items: center;
      }

      .hr-service-line {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        font-size: 0.92rem;
        font-weight: 600;
        color: var(--hr-olive);
        margin-bottom: 16px;
      }

      .hr-olive-rule {
        width: 28px;
        height: 2px;
        background: var(--hr-olive);
      }

      .hr-h1 {
        font-size: clamp(2.8rem, 5vw, 4.3rem);
        font-weight: 800;
        letter-spacing: -0.02em;
        line-height: 1.1;
        margin: 0 0 20px;
        color: var(--hr-ink);
      }

      .hr-hero-desc {
        font-size: 1.15rem;
        line-height: 1.85;
        color: var(--hr-muted);
        margin: 0 0 32px;
        max-width: 560px;
      }

      .hr-hero-meta-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 230px));
        gap: 14px;
        margin-bottom: 34px;
      }

      .hr-hero-stat {
        background: var(--hr-white);
        border: 1px solid var(--hr-border);
        border-radius: 10px;
        padding: 12px 16px;
        display: flex;
        flex-direction: column;
      }

      .hr-stat-k {
        font-size: 0.78rem;
        color: var(--hr-muted);
      }

      .hr-stat-v {
        font-size: 1.04rem;
        font-weight: 700;
        color: var(--hr-ink);
      }

      .hr-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
      }

      .hr-btn-solid {
        background: var(--hr-olive);
        color: #fff;
        border: 1px solid var(--hr-olive);
        border-radius: 8px;
        padding: 13px 26px;
        font-size: 0.98rem;
        font-weight: 600;
        text-decoration: none;
        cursor: pointer;
        transition: all 0.2s ease;
      }

      .hr-btn-solid:hover:not(:disabled) {
        background: var(--hr-blue);
        border-color: var(--hr-blue);
        color: #fff;
      }

      .hr-btn-solid:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .hr-full {
        width: 100%;
      }

      .hr-btn-line {
        background: var(--hr-white);
        color: var(--hr-ink);
        border: 1px solid var(--hr-border);
        border-radius: 8px;
        padding: 13px 24px;
        font-size: 0.98rem;
        font-weight: 500;
        text-decoration: none;
        cursor: pointer;
        transition: all 0.2s ease;
      }

      .hr-btn-line:hover {
        border-color: var(--hr-olive);
        color: var(--hr-olive);
      }

      /* Portrait Card */
      .hr-portrait-card {
        margin: 0;
        background: var(--hr-white);
        border: 1px solid var(--hr-border);
        border-radius: 16px;
        padding: 14px;
        box-shadow: 0 24px 50px rgba(26, 36, 33, 0.09);
      }

      .hr-portrait-frame {
        border-radius: 10px;
        overflow: hidden;
        aspect-ratio: 3 / 4;
        background: #d8e6ee;
      }

      .hr-portrait-frame img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: top center;
        display: block;
      }

      .hr-portrait-card figcaption {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 14px 6px 4px;
        font-size: 0.9rem;
        color: var(--hr-muted);
      }

      .hr-fig-year {
        font-weight: 700;
        color: var(--hr-olive);
        direction: ltr;
      }

      /* Sections */
      .hr-section {
        padding: 84px 0;
      }

      .hr-surface-section {
        background: var(--hr-white);
        border-top: 1px solid var(--hr-border);
        border-bottom: 1px solid var(--hr-border);
      }

      .hr-section-num {
        display: inline-block;
        font-size: 0.85rem;
        font-weight: 700;
        color: var(--hr-brass);
        letter-spacing: 0.08em;
        margin-bottom: 4px;
      }

      .hr-top-heading {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        margin-bottom: 36px;
        border-bottom: 1px solid var(--hr-border);
        padding-bottom: 18px;
      }

      .hr-top-heading h2,
      .hr-side-heading h2,
      .hr-battle-sidebar h2 {
        font-size: clamp(1.9rem, 3.2vw, 2.5rem);
        font-weight: 800;
        margin: 0;
        color: var(--hr-ink);
      }

      .hr-photo-count {
        font-size: 0.92rem;
        color: var(--hr-muted);
      }

      /* Editorial About */
      .hr-editorial-grid {
        display: grid;
        grid-template-columns: 0.42fr 0.58fr;
        gap: 48px;
        align-items: start;
      }

      .hr-side-note {
        margin: 14px 0 0;
        color: var(--hr-muted);
        font-size: 1.02rem;
      }

      .hr-editorial-body {
        background: var(--hr-white);
        border: 1px solid var(--hr-border);
        border-radius: 14px;
        padding: 36px 40px;
      }

      .hr-editorial-body p {
        margin: 0;
        font-size: 1.1rem;
        line-height: 1.92;
        color: #2f3b37;
      }

      .hr-inline-rule {
        height: 1px;
        background: var(--hr-border);
        margin: 24px 0;
      }

      /* Gallery Mosaic */
      .hr-mosaic {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 16px;
      }

      .hr-tile {
        border: 1px solid var(--hr-border);
        border-radius: 10px;
        overflow: hidden;
        padding: 0;
        background: #e5e8e4;
        aspect-ratio: 4 / 3;
        cursor: pointer;
      }

      .hr-tile img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: transform 0.35s ease;
      }

      .hr-tile:hover img {
        transform: scale(1.05);
      }

      .hr-more-row {
        text-align: center;
        margin-top: 28px;
      }

      /* Video */
      .hr-video-shell {
        max-width: 940px;
        margin: 0 auto;
        background: var(--hr-white);
        border: 1px solid var(--hr-border);
        border-radius: 16px;
        padding: 14px;
        box-shadow: 0 18px 42px rgba(26, 36, 33, 0.08);
      }

      .hr-video-box {
        position: relative;
        padding-top: 66.67%;
        border-radius: 10px;
        overflow: hidden;
        background: #141b19;
      }

      .hr-video-box iframe {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
      }

      /* Battle */
      .hr-battle-section {
        background: var(--hr-white);
        border-top: 1px solid var(--hr-border);
        border-bottom: 1px solid var(--hr-border);
      }

      .hr-battle-grid {
        display: grid;
        grid-template-columns: 340px 1fr;
        gap: 48px;
        align-items: start;
      }

      .hr-battle-sidebar {
        position: sticky;
        top: 96px;
      }

      .hr-battle-facts {
        margin: 22px 0;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .hr-battle-facts div {
        background: var(--hr-bg);
        border: 1px solid var(--hr-border);
        border-radius: 10px;
        padding: 12px 16px;
        display: flex;
        flex-direction: column;
      }

      .hr-battle-facts small {
        font-size: 0.78rem;
        color: var(--hr-muted);
      }

      .hr-battle-facts strong {
        font-size: 1rem;
        color: var(--hr-ink);
      }

      .hr-medal-card {
        background: var(--hr-olive);
        color: #f4f6f3;
        border-radius: 12px;
        padding: 22px;
      }

      .hr-medal-head {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #e4caa0;
        font-weight: 700;
        margin-bottom: 10px;
      }

      .hr-medal-card p {
        margin: 0;
        font-family: "Frank Ruhl Libre", serif;
        font-size: 1.15rem;
        line-height: 1.65;
      }

      .hr-battle-chapters {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }

      .hr-battle-item {
        background: var(--hr-bg);
        border: 1px solid var(--hr-border);
        border-radius: 12px;
        padding: 26px 28px;
      }

      .hr-battle-item header {
        display: flex;
        align-items: baseline;
        gap: 12px;
        margin-bottom: 10px;
      }

      .hr-ch-step {
        font-weight: 800;
        color: var(--hr-blue);
        font-size: 0.92rem;
      }

      .hr-battle-item h3 {
        font-size: 1.25rem;
        font-weight: 700;
        margin: 0;
      }

      .hr-battle-item p {
        margin: 0;
        font-size: 1.04rem;
        line-height: 1.88;
        color: #35423d;
      }

      /* Candles */
      .hr-candles-layout {
        display: grid;
        grid-template-columns: 360px 1fr;
        gap: 32px;
        align-items: start;
      }

      .hr-candle-composer {
        background: var(--hr-white);
        border: 1px solid var(--hr-border);
        border-radius: 14px;
        padding: 28px;
        position: sticky;
        top: 96px;
      }

      .hr-candle-composer h3 {
        font-size: 1.3rem;
        font-weight: 700;
        margin: 0 0 6px;
      }

      .hr-composer-sub {
        color: var(--hr-muted);
        font-size: 0.94rem;
        margin: 0 0 20px;
      }

      .hr-form {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .hr-form label {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.88rem;
        font-weight: 600;
      }

      .hr-form input,
      .hr-form textarea {
        width: 100%;
        border: 1px solid var(--hr-border);
        border-radius: 8px;
        padding: 11px 12px;
        font-family: inherit;
        font-size: 0.98rem;
        background: var(--hr-bg);
      }

      .hr-form input:focus,
      .hr-form textarea:focus {
        outline: none;
        border-color: var(--hr-olive);
        background: #fff;
      }

      .hr-done-state {
        text-align: center;
        padding: 16px 0;
      }

      .hr-done-state h3 {
        margin: 14px 0 18px;
      }

      .hr-feed-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 16px;
      }

      .hr-candle-tile {
        background: var(--hr-white);
        border: 1px solid var(--hr-border);
        border-radius: 12px;
        padding: 20px;
      }

      .hr-tile-top {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 10px;
      }

      .hr-candle-glyph {
        width: 24px;
        height: 36px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-end;
        flex-shrink: 0;
      }

      .hr-candle-glyph-lg {
        margin: 0 auto;
        transform: scale(1.25);
      }

      .hr-f {
        width: 9px;
        height: 15px;
        border-radius: 50% 50% 35% 35%;
        background: radial-gradient(circle at 50% 70%, #fff7d1, #e8a43b 60%, #c76912);
        margin-bottom: 2px;
        animation: hrFlicker 1.4s ease-in-out infinite alternate;
      }

      .hr-w {
        width: 14px;
        height: 18px;
        border-radius: 2px 2px 3px 3px;
        background: #e8e4dc;
        border: 1px solid rgba(26, 36, 33, 0.12);
      }

      @keyframes hrFlicker {
        0% {
          transform: scale(0.95, 1.03) rotate(-2deg);
        }
        100% {
          transform: scale(1.06, 0.96) rotate(2deg);
        }
      }

      .hr-candle-tile h4 {
        margin: 0;
        font-size: 1rem;
        font-weight: 700;
      }

      .hr-candle-tile time {
        font-size: 0.8rem;
        color: var(--hr-muted);
      }

      .hr-candle-tile p {
        margin: 0;
        font-size: 0.95rem;
        color: #3a4742;
        line-height: 1.65;
        white-space: pre-line;
      }

      .hr-expand {
        margin-top: 6px;
        background: none;
        border: none;
        padding: 0;
        color: var(--hr-blue);
        font-size: 0.86rem;
        font-weight: 600;
        cursor: pointer;
      }

      .hr-pager {
        margin-top: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 16px;
      }

      .hr-pager button {
        background: var(--hr-white);
        border: 1px solid var(--hr-border);
        border-radius: 8px;
        padding: 8px 18px;
        cursor: pointer;
      }

      .hr-pager button:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      /* Footer */
      .hr-footer {
        background: var(--hr-ink);
        color: rgba(255, 255, 255, 0.84);
        padding: 32px 0;
      }

      .hr-footer-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 14px;
      }

      .hr-footer a {
        color: #e4caa0;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }

      /* Lightbox */
      .hr-lightbox {
        position: fixed;
        inset: 0;
        z-index: 1200;
        background: rgba(16, 22, 20, 0.93);
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .hr-lb-stage img {
        max-width: 84vw;
        max-height: 82vh;
        object-fit: contain;
        border-radius: 8px;
      }

      .hr-lb-close {
        position: fixed;
        top: 20px;
        left: 24px;
        width: 42px;
        height: 42px;
        border-radius: 50%;
        border: none;
        background: rgba(255, 255, 255, 0.16);
        color: #fff;
        font-size: 1.6rem;
        cursor: pointer;
      }

      .hr-lb-btn {
        position: fixed;
        top: 50%;
        transform: translateY(-50%);
        width: 46px;
        height: 46px;
        border-radius: 50%;
        border: none;
        background: rgba(255, 255, 255, 0.16);
        color: #fff;
        font-size: 1.3rem;
        cursor: pointer;
      }

      .hr-lb-prev {
        right: 18px;
      }

      .hr-lb-next {
        left: 18px;
      }

      .hr-lb-index {
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        color: rgba(255, 255, 255, 0.85);
        font-size: 0.9rem;
      }

      @media (max-width: 980px) {
        .hr-hero-split,
        .hr-editorial-grid,
        .hr-battle-grid,
        .hr-candles-layout {
          grid-template-columns: 1fr;
        }
        .hr-battle-sidebar,
        .hr-candle-composer {
          position: static;
        }
        .hr-portrait-card {
          max-width: 380px;
          margin: 0 auto;
        }
        .hr-mosaic {
          grid-template-columns: repeat(2, 1fr);
        }
      }

      @media (max-width: 768px) {
        .hr-burger {
          display: flex;
        }
        .hr-logo-years {
          display: none;
        }
        .hr-nav {
          position: fixed;
          top: 70px;
          right: 0;
          left: 0;
          background: var(--hr-white);
          border-bottom: 1px solid var(--hr-border);
          flex-direction: column;
          padding: 20px;
          gap: 14px;
          transform: translateY(-130%);
          opacity: 0;
          pointer-events: none;
          transition: all 0.25s ease;
        }
        .hr-nav.open {
          transform: translateY(0);
          opacity: 1;
          pointer-events: auto;
        }
        .hr-section {
          padding: 62px 0;
        }
        .hr-editorial-body {
          padding: 24px;
        }
        .hr-feed-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class DesignHeritageComponent implements OnInit, OnDestroy {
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
