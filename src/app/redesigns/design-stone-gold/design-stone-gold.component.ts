import { Component, HostListener, OnDestroy, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";
import { Subscription } from "rxjs";
import { MEMORIAL_CONTENT } from "../memorial-content.data";
import { MemorialCandleService } from "../memorial-candle.service";
import { Candle } from "../../interfaces/candle.interface";

@Component({
  selector: "app-design-stone-gold",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="sg-root" dir="rtl">
      <!-- Navigation -->
      <header class="sg-header" [class.scrolled]="isScrolled">
        <div class="sg-container sg-nav-inner">
          <a href="#sg-top" class="sg-brand" (click)="scrollTo($event, 'sg-top')">
            <span class="sg-brand-mark" aria-hidden="true"></span>
            <span class="sg-brand-text">לזכרו של גדי רחמים</span>
          </a>

          <nav class="sg-nav-links" [class.open]="mobileMenuOpen" aria-label="ניווט ראשי">
            <a href="#sg-about" (click)="scrollTo($event, 'sg-about')">על גדי</a>
            <a href="#sg-gallery" (click)="scrollTo($event, 'sg-gallery')">גלריה</a>
            <a href="#sg-video" (click)="scrollTo($event, 'sg-video')">סרטון הנצחה</a>
            <a href="#sg-battle" (click)="scrollTo($event, 'sg-battle')">סיפור הגבורה</a>
            <a href="#sg-candles" class="sg-nav-cta" (click)="scrollTo($event, 'sg-candles')">הדלקת נר</a>
            <a
              [href]="content.facebookGroupUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="sg-fb-link"
              aria-label="קבוצת הפייסבוק לזכרו של גדי"
            >
              <i class="fab fa-facebook-f"></i>
              <span class="sg-fb-label">קבוצת ההנצחה</span>
            </a>
          </nav>

          <button
            type="button"
            class="sg-menu-btn"
            (click)="mobileMenuOpen = !mobileMenuOpen"
            [attr.aria-expanded]="mobileMenuOpen"
            aria-label="תפריט ניווט"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </header>

      <!-- Hero Section -->
      <section id="sg-top" class="sg-hero">
        <div class="sg-hero-wash" aria-hidden="true"></div>
        <div class="sg-container sg-hero-grid">
          <div class="sg-hero-copy">
            <p class="sg-kicker">לזכרו של גיבור ישראל · תנצב״ה</p>
            <h1 class="sg-title">{{ content.fullName }}</h1>
            <div class="sg-years-row">
              <span class="sg-years">{{ content.years }}</span>
              <span class="sg-divider-dot" aria-hidden="true"></span>
              <span class="sg-tagline">{{ content.heroTagline }}</span>
            </div>
            <p class="sg-lead">{{ content.heroSubtitle }}</p>

            <div class="sg-hero-actions">
              <a href="#sg-candles" class="sg-btn-primary" (click)="scrollTo($event, 'sg-candles')">
                הדליקו נר זיכרון
              </a>
              <a href="#sg-battle" class="sg-btn-secondary" (click)="scrollTo($event, 'sg-battle')">
                לסיפור הגבורה
              </a>
            </div>
          </div>

          <div class="sg-hero-visual">
            <div class="sg-portrait-arch">
              <div class="sg-arch-ring" aria-hidden="true"></div>
              <div class="sg-arch-bg">
                <img [src]="content.heroCutoutImage" [alt]="content.fullName" class="sg-portrait-img" />
              </div>
              <div class="sg-portrait-caption">
                <span>עיטור האומץ</span>
                <span>·</span>
                <span>ציר המתפללים, חברון</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Subtle Key Facts Band -->
        <div class="sg-container">
          <div class="sg-facts-band">
            <div class="sg-fact-item" *ngFor="let item of content.highlights">
              <span class="sg-fact-label">{{ item.label }}</span>
              <span class="sg-fact-value">{{ item.value }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- About Section -->
      <section id="sg-about" class="sg-section sg-about-section">
        <div class="sg-container">
          <div class="sg-section-head">
            <span class="sg-eyebrow">דמותו ודרכו</span>
            <h2 class="sg-section-title">על גדי</h2>
            <div class="sg-ornament" aria-hidden="true"></div>
          </div>

          <div class="sg-about-layout">
            <article class="sg-paper-card">
              <span class="sg-card-num" aria-hidden="true">א׳</span>
              <h3 class="sg-card-title">שורשים, משפחה ואהבת החיים</h3>
              <p>{{ content.aboutParagraphs[0] }}</p>
            </article>

            <article class="sg-paper-card sg-paper-card-accent">
              <span class="sg-card-num" aria-hidden="true">ב׳</span>
              <h3 class="sg-card-title">לב רחב, צניעות וחיוך בלתי נשכח</h3>
              <p>{{ content.aboutParagraphs[1] }}</p>
            </article>
          </div>
        </div>
      </section>

      <!-- Gallery Section -->
      <section id="sg-gallery" class="sg-section sg-gallery-section">
        <div class="sg-container">
          <div class="sg-section-head">
            <span class="sg-eyebrow">רגעים שנשארים לעד</span>
            <h2 class="sg-section-title">גלריית תמונות</h2>
            <div class="sg-ornament" aria-hidden="true"></div>
          </div>

          <div class="sg-gallery-grid">
            <button
              type="button"
              class="sg-photo-tile"
              *ngFor="let photo of visiblePhotos; let idx = index"
              (click)="openLightbox(idx)"
              [attr.aria-label]="'פתח ' + photo.alt"
            >
              <img [src]="photo.src" [alt]="photo.alt" loading="lazy" />
              <span class="sg-photo-overlay">
                <i class="fas fa-expand-alt"></i>
              </span>
            </button>
          </div>

          <div class="sg-gallery-more" *ngIf="content.photos.length > 8">
            <button type="button" class="sg-btn-outline" (click)="showAllPhotos = !showAllPhotos">
              {{ showAllPhotos ? "הצג פחות תמונות" : "הצג את כל " + content.photos.length + " התמונות" }}
            </button>
          </div>
        </div>
      </section>

      <!-- Video Section -->
      <section id="sg-video" class="sg-section sg-video-section">
        <div class="sg-container">
          <div class="sg-section-head">
            <span class="sg-eyebrow">זיכרון מצולם</span>
            <h2 class="sg-section-title">סרטון הנצחה</h2>
            <div class="sg-ornament" aria-hidden="true"></div>
          </div>

          <div class="sg-video-frame">
            <div class="sg-video-aspect">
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

      <!-- Battle Story Section -->
      <section id="sg-battle" class="sg-section sg-battle-section">
        <div class="sg-container">
          <div class="sg-section-head">
            <span class="sg-eyebrow">ציר המתפללים, חברון · 2002</span>
            <h2 class="sg-section-title">סיפור הגבורה</h2>
            <div class="sg-ornament" aria-hidden="true"></div>
          </div>

          <div class="sg-timeline">
            <article class="sg-chapter" *ngFor="let chapter of content.battleChapters">
              <div class="sg-chapter-marker">
                <span>{{ chapter.step }}</span>
              </div>
              <div class="sg-chapter-body">
                <h3>{{ chapter.title }}</h3>
                <p>{{ chapter.text }}</p>
              </div>
            </article>
          </div>

          <aside class="sg-citation-plaque">
            <div class="sg-citation-badge">
              <i class="fas fa-award"></i>
              <span>עיטור האומץ</span>
            </div>
            <blockquote>"{{ content.medalCitation }}"</blockquote>
          </aside>
        </div>
      </section>

      <!-- Candle Memorial Section -->
      <section id="sg-candles" class="sg-section sg-candles-section">
        <div class="sg-container">
          <div class="sg-section-head">
            <span class="sg-eyebrow">נר ה׳ נשמת אדם</span>
            <h2 class="sg-section-title">הדליקו נר זיכרון לגדי</h2>
            <p class="sg-section-sub" *ngIf="candles.length > 0">
              עד כה הודלקו <strong>{{ candles.length }}</strong> נרות זיכרון לזכרו
            </p>
            <div class="sg-ornament" aria-hidden="true"></div>
          </div>

          <div class="sg-candle-form-wrap" *ngIf="!submitted">
            <form (ngSubmit)="submitCandle()" class="sg-candle-form">
              <div class="sg-form-row">
                <label for="sg-candle-name">שמך</label>
                <input
                  id="sg-candle-name"
                  name="sgCandleName"
                  type="text"
                  [(ngModel)]="formName"
                  placeholder="הקלד/י את שמך"
                  required
                />
              </div>
              <div class="sg-form-row">
                <label for="sg-candle-msg">הקדשה או זיכרון (לא חובה)</label>
                <textarea
                  id="sg-candle-msg"
                  name="sgCandleMsg"
                  rows="3"
                  [(ngModel)]="formMessage"
                  placeholder="תרצו להוסיף כמה מילים לזכרו של גדי?"
                ></textarea>
              </div>
              <button type="submit" class="sg-btn-primary sg-submit-btn" [disabled]="submitting || !formName.trim()">
                <span class="sg-mini-flame" aria-hidden="true"></span>
                <span>{{ submitting ? "מדליק נר..." : "הדלקת נר זיכרון" }}</span>
              </button>
            </form>
          </div>

          <div class="sg-success-box" *ngIf="submitted">
            <div class="sg-candle-icon sg-candle-icon-lg" aria-hidden="true">
              <span class="sg-flame"></span>
              <span class="sg-wax"></span>
            </div>
            <h3>תודה שהקדשת רגע להדליק נר ולהוסיף אור</h3>
            <p>הנר שלך נוסף לקיר ההנצחה לזכרו של גדי.</p>
            <button type="button" class="sg-btn-outline" (click)="submitted = false">הדלקת נר נוסף</button>
          </div>

          <div class="sg-candles-grid" *ngIf="pagedCandles.length > 0">
            <article class="sg-candle-card" *ngFor="let candle of pagedCandles; let i = index">
              <div class="sg-candle-top">
                <div class="sg-candle-icon" aria-hidden="true">
                  <span class="sg-flame"></span>
                  <span class="sg-wax"></span>
                </div>
                <div class="sg-candle-meta">
                  <h4>{{ candle.submitterName || "אורח/ת" }}</h4>
                  <time>{{ candle.lightingDate | date : "dd/MM/yyyy" }}</time>
                </div>
              </div>
              <p class="sg-candle-msg" *ngIf="candle.message">
                {{ getCandleMessage(candle.message, i) }}
              </p>
              <button
                type="button"
                class="sg-read-more"
                *ngIf="isLong(candle.message)"
                (click)="toggleExpand(i)"
              >
                {{ expanded[pageKey(i)] ? "הצג פחות" : "קרא עוד" }}
              </button>
            </article>
          </div>

          <div class="sg-pagination" *ngIf="totalPages > 1">
            <button type="button" class="sg-page-btn" (click)="prevPage()" [disabled]="currentPage === 0">
              הקודם
            </button>
            <span class="sg-page-status">עמוד {{ currentPage + 1 }} מתוך {{ totalPages }}</span>
            <button
              type="button"
              class="sg-page-btn"
              (click)="nextPage()"
              [disabled]="currentPage >= totalPages - 1"
            >
              הבא
            </button>
          </div>
        </div>
      </section>

      <!-- Footer -->
      <footer class="sg-footer">
        <div class="sg-container sg-footer-inner">
          <p class="sg-footer-title">{{ content.fullName }} · {{ content.years }}</p>
          <p class="sg-footer-note">{{ content.footerText }}</p>
          <a
            [href]="content.facebookGroupUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="sg-footer-fb"
          >
            <i class="fab fa-facebook-square"></i>
            <span>לקבוצת ההנצחה בפייסבוק</span>
          </a>
        </div>
      </footer>

      <!-- Lightbox -->
      <div
        class="sg-lightbox"
        *ngIf="lightboxIndex !== null"
        (click)="closeLightbox()"
        role="dialog"
        aria-modal="true"
        aria-label="תצוגת תמונה מוגדלת"
      >
        <div class="sg-lightbox-inner" (click)="$event.stopPropagation()">
          <button type="button" class="sg-lb-close" (click)="closeLightbox()" aria-label="סגור">×</button>
          <button type="button" class="sg-lb-nav sg-lb-prev" (click)="prevPhoto()" aria-label="תמונה קודמת">
            &#8594;
          </button>
          <img
            [src]="content.photos[lightboxIndex].src"
            [alt]="content.photos[lightboxIndex].alt"
            class="sg-lb-img"
          />
          <button type="button" class="sg-lb-nav sg-lb-next" (click)="nextPhoto()" aria-label="תמונה הבאה">
            &#8592;
          </button>
          <div class="sg-lb-counter">{{ lightboxIndex + 1 }} / {{ content.photos.length }}</div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .sg-root {
        --sg-bg: #f6f2ea;
        --sg-surface: #fbf9f5;
        --sg-surface-alt: #ede6d8;
        --sg-ink: #1a2433;
        --sg-ink-soft: #4c5767;
        --sg-gold: #9c7b49;
        --sg-gold-soft: rgba(156, 123, 73, 0.22);
        --sg-border: rgba(26, 36, 51, 0.11);
        font-family: "Heebo", "Segoe UI", Arial, sans-serif;
        background-color: var(--sg-bg);
        color: var(--sg-ink);
        min-height: 100vh;
        line-height: 1.75;
        text-align: right;
      }

      .sg-container {
        width: 100%;
        max-width: 1180px;
        margin: 0 auto;
        padding: 0 24px;
      }

      /* Header */
      .sg-header {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        z-index: 900;
        background: rgba(246, 242, 234, 0.86);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border-bottom: 1px solid transparent;
        transition: all 0.3s ease;
      }

      .sg-header.scrolled {
        background: rgba(251, 249, 245, 0.96);
        border-bottom-color: var(--sg-border);
        box-shadow: 0 8px 28px rgba(26, 36, 51, 0.06);
      }

      .sg-nav-inner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        height: 74px;
      }

      .sg-brand {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        text-decoration: none;
        color: var(--sg-ink);
        font-family: "Frank Ruhl Libre", serif;
        font-weight: 700;
        font-size: 1.25rem;
      }

      .sg-brand-mark {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--sg-gold);
        box-shadow: 0 0 0 4px rgba(156, 123, 73, 0.18);
      }

      .sg-nav-links {
        display: flex;
        align-items: center;
        gap: 26px;
      }

      .sg-nav-links a {
        text-decoration: none;
        color: var(--sg-ink-soft);
        font-size: 0.96rem;
        font-weight: 500;
        transition: color 0.2s ease;
      }

      .sg-nav-links a:hover {
        color: var(--sg-ink);
      }

      .sg-nav-links a.sg-nav-cta {
        background: var(--sg-ink);
        color: #fbf9f5;
        padding: 8px 18px;
        border-radius: 999px;
        font-size: 0.9rem;
      }

      .sg-nav-links a.sg-nav-cta:hover {
        background: var(--sg-gold);
        color: #fff;
      }

      .sg-fb-link {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: var(--sg-ink-soft);
      }

      .sg-fb-label {
        display: none;
      }

      .sg-menu-btn {
        display: none;
        background: none;
        border: 1px solid var(--sg-border);
        border-radius: 8px;
        width: 42px;
        height: 42px;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;
        cursor: pointer;
      }

      .sg-menu-btn span {
        width: 20px;
        height: 2px;
        background: var(--sg-ink);
        border-radius: 2px;
      }

      /* Hero */
      .sg-hero {
        position: relative;
        padding: 124px 0 64px;
        overflow: hidden;
      }

      .sg-hero-wash {
        position: absolute;
        inset: 0;
        background: radial-gradient(circle at 20% 28%, rgba(156, 123, 73, 0.14), transparent 52%),
          radial-gradient(circle at 85% 75%, rgba(26, 36, 51, 0.06), transparent 48%);
        pointer-events: none;
      }

      .sg-hero-grid {
        position: relative;
        display: grid;
        grid-template-columns: 1.15fr 0.85fr;
        gap: 56px;
        align-items: center;
      }

      .sg-kicker {
        font-size: 0.92rem;
        font-weight: 500;
        letter-spacing: 0.06em;
        color: var(--sg-gold);
        margin: 0 0 12px;
      }

      .sg-title {
        font-family: "Frank Ruhl Libre", serif;
        font-size: clamp(2.8rem, 5.2vw, 4.4rem);
        font-weight: 700;
        line-height: 1.12;
        letter-spacing: -0.01em;
        color: var(--sg-ink);
        margin: 0 0 18px;
      }

      .sg-years-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        margin-bottom: 22px;
        color: var(--sg-ink-soft);
        font-size: 1.05rem;
      }

      .sg-years {
        font-family: "Frank Ruhl Libre", serif;
        font-weight: 700;
        color: var(--sg-ink);
        font-size: 1.2rem;
        direction: ltr;
        unicode-bidi: isolate;
      }

      .sg-divider-dot {
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: var(--sg-gold);
      }

      .sg-lead {
        font-size: 1.15rem;
        line-height: 1.85;
        color: var(--sg-ink-soft);
        max-width: 560px;
        margin: 0 0 32px;
      }

      .sg-hero-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 14px;
      }

      .sg-btn-primary {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        background: var(--sg-ink);
        color: #fbf9f5;
        border: 1px solid var(--sg-ink);
        border-radius: 999px;
        padding: 13px 28px;
        font-size: 0.98rem;
        font-weight: 500;
        text-decoration: none;
        cursor: pointer;
        transition: all 0.25s ease;
      }

      .sg-btn-primary:hover:not(:disabled) {
        background: var(--sg-gold);
        border-color: var(--sg-gold);
        color: #fff;
        transform: translateY(-2px);
        box-shadow: 0 10px 24px rgba(156, 123, 73, 0.25);
      }

      .sg-btn-primary:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }

      .sg-btn-secondary {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: transparent;
        color: var(--sg-ink);
        border: 1px solid var(--sg-border);
        border-radius: 999px;
        padding: 13px 26px;
        font-size: 0.98rem;
        font-weight: 500;
        text-decoration: none;
        transition: all 0.25s ease;
      }

      .sg-btn-secondary:hover {
        border-color: var(--sg-gold);
        color: var(--sg-gold);
        background: rgba(255, 255, 255, 0.65);
      }

      .sg-btn-outline {
        background: var(--sg-surface);
        color: var(--sg-ink);
        border: 1px solid var(--sg-border);
        border-radius: 999px;
        padding: 11px 26px;
        font-size: 0.95rem;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s ease;
      }

      .sg-btn-outline:hover {
        border-color: var(--sg-gold);
        color: var(--sg-gold);
      }

      /* Portrait Arch */
      .sg-hero-visual {
        display: flex;
        justify-content: center;
      }

      .sg-portrait-arch {
        position: relative;
        width: 100%;
        max-width: 370px;
        text-align: center;
      }

      .sg-arch-ring {
        position: absolute;
        inset: -12px -12px 34px -12px;
        border: 1px solid var(--sg-gold-soft);
        border-radius: 200px 200px 24px 24px;
        pointer-events: none;
      }

      .sg-arch-bg {
        background: linear-gradient(180deg, #e7dfd0 0%, #f3ede2 100%);
        border-radius: 190px 190px 20px 20px;
        padding: 28px 24px 0;
        overflow: hidden;
        box-shadow: 0 24px 54px rgba(26, 36, 51, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.8);
      }

      .sg-portrait-img {
        width: 100%;
        max-height: 410px;
        object-fit: contain;
        object-position: bottom center;
        display: block;
        filter: drop-shadow(0 10px 20px rgba(26, 36, 51, 0.12));
      }

      .sg-portrait-caption {
        margin-top: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        font-size: 0.9rem;
        color: var(--sg-ink-soft);
      }

      /* Facts Band */
      .sg-facts-band {
        margin-top: 56px;
        background: var(--sg-surface);
        border: 1px solid var(--sg-border);
        border-radius: 16px;
        padding: 24px 32px;
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 20px;
        box-shadow: 0 10px 30px rgba(26, 36, 51, 0.04);
      }

      .sg-fact-item {
        display: flex;
        flex-direction: column;
        gap: 4px;
        border-left: 1px solid var(--sg-border);
        padding-left: 16px;
      }

      .sg-fact-item:last-child {
        border-left: none;
        padding-left: 0;
      }

      .sg-fact-label {
        font-size: 0.82rem;
        color: var(--sg-gold);
        font-weight: 500;
      }

      .sg-fact-value {
        font-family: "Frank Ruhl Libre", serif;
        font-size: 1.25rem;
        font-weight: 700;
        color: var(--sg-ink);
      }

      /* Sections */
      .sg-section {
        padding: 88px 0;
      }

      .sg-section-head {
        text-align: center;
        max-width: 640px;
        margin: 0 auto 48px;
      }

      .sg-eyebrow {
        display: block;
        font-size: 0.88rem;
        letter-spacing: 0.06em;
        color: var(--sg-gold);
        font-weight: 500;
        margin-bottom: 8px;
      }

      .sg-section-title {
        font-family: "Frank Ruhl Libre", serif;
        font-size: clamp(2rem, 3.6vw, 2.8rem);
        font-weight: 700;
        color: var(--sg-ink);
        margin: 0 0 14px;
      }

      .sg-section-sub {
        color: var(--sg-ink-soft);
        margin: 0 0 14px;
        font-size: 1rem;
      }

      .sg-ornament {
        width: 56px;
        height: 2px;
        background: var(--sg-gold);
        margin: 0 auto;
        opacity: 0.7;
      }

      /* About */
      .sg-about-layout {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 28px;
      }

      .sg-paper-card {
        background: var(--sg-surface);
        border: 1px solid var(--sg-border);
        border-radius: 18px;
        padding: 40px 36px;
        position: relative;
        box-shadow: 0 14px 36px rgba(26, 36, 51, 0.045);
      }

      .sg-paper-card-accent {
        background: linear-gradient(155deg, #fbf9f5 0%, #f1eadc 100%);
      }

      .sg-card-num {
        font-family: "Frank Ruhl Libre", serif;
        font-size: 2rem;
        color: var(--sg-gold);
        opacity: 0.45;
        display: block;
        line-height: 1;
        margin-bottom: 12px;
      }

      .sg-card-title {
        font-family: "Frank Ruhl Libre", serif;
        font-size: 1.5rem;
        font-weight: 700;
        color: var(--sg-ink);
        margin: 0 0 16px;
      }

      .sg-paper-card p {
        font-size: 1.08rem;
        line-height: 1.9;
        color: var(--sg-ink-soft);
        margin: 0;
      }

      /* Gallery */
      .sg-gallery-section {
        background: var(--sg-surface-alt);
      }

      .sg-gallery-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 18px;
      }

      .sg-photo-tile {
        position: relative;
        border: none;
        padding: 0;
        background: #ddd5c5;
        border-radius: 12px;
        overflow: hidden;
        aspect-ratio: 4 / 3;
        cursor: pointer;
        box-shadow: 0 6px 18px rgba(26, 36, 51, 0.07);
      }

      .sg-photo-tile img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: transform 0.45s ease;
      }

      .sg-photo-overlay {
        position: absolute;
        inset: 0;
        background: rgba(26, 36, 51, 0.34);
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        font-size: 1.2rem;
        transition: opacity 0.25s ease;
      }

      .sg-photo-tile:hover img {
        transform: scale(1.06);
      }

      .sg-photo-tile:hover .sg-photo-overlay {
        opacity: 1;
      }

      .sg-gallery-more {
        text-align: center;
        margin-top: 32px;
      }

      /* Video */
      .sg-video-frame {
        max-width: 900px;
        margin: 0 auto;
        background: var(--sg-surface);
        padding: 16px;
        border-radius: 20px;
        border: 1px solid var(--sg-border);
        box-shadow: 0 22px 50px rgba(26, 36, 51, 0.09);
      }

      .sg-video-aspect {
        position: relative;
        padding-top: 66.67%;
        border-radius: 12px;
        overflow: hidden;
        background: #141b24;
      }

      .sg-video-aspect iframe {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
      }

      /* Battle Story */
      .sg-battle-section {
        background: var(--sg-surface);
      }

      .sg-timeline {
        max-width: 860px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 24px;
      }

      .sg-chapter {
        display: grid;
        grid-template-columns: 64px 1fr;
        gap: 20px;
        align-items: start;
        padding: 28px;
        background: var(--sg-bg);
        border: 1px solid var(--sg-border);
        border-radius: 16px;
      }

      .sg-chapter-marker {
        width: 52px;
        height: 52px;
        border-radius: 50%;
        background: var(--sg-surface);
        border: 1px solid var(--sg-gold-soft);
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: "Frank Ruhl Libre", serif;
        font-weight: 700;
        color: var(--sg-gold);
        font-size: 1.15rem;
      }

      .sg-chapter-body h3 {
        font-family: "Frank Ruhl Libre", serif;
        font-size: 1.35rem;
        font-weight: 700;
        color: var(--sg-ink);
        margin: 0 0 10px;
      }

      .sg-chapter-body p {
        margin: 0;
        font-size: 1.04rem;
        line-height: 1.88;
        color: var(--sg-ink-soft);
      }

      .sg-citation-plaque {
        max-width: 860px;
        margin: 40px auto 0;
        background: var(--sg-ink);
        color: #f6f2ea;
        border-radius: 18px;
        padding: 36px 40px;
        text-align: center;
        position: relative;
      }

      .sg-citation-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: #dfc08c;
        font-size: 0.95rem;
        font-weight: 500;
        margin-bottom: 14px;
      }

      .sg-citation-plaque blockquote {
        font-family: "Frank Ruhl Libre", serif;
        font-size: clamp(1.25rem, 2.2vw, 1.65rem);
        line-height: 1.65;
        margin: 0;
        font-weight: 400;
      }

      /* Candles */
      .sg-candles-section {
        background: linear-gradient(180deg, var(--sg-bg) 0%, #ede6d8 100%);
      }

      .sg-candle-form-wrap {
        max-width: 540px;
        margin: 0 auto 48px;
        background: var(--sg-surface);
        border: 1px solid var(--sg-border);
        border-radius: 18px;
        padding: 32px;
        box-shadow: 0 14px 36px rgba(26, 36, 51, 0.06);
      }

      .sg-candle-form {
        display: flex;
        flex-direction: column;
        gap: 18px;
      }

      .sg-form-row {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .sg-form-row label {
        font-size: 0.9rem;
        font-weight: 500;
        color: var(--sg-ink);
      }

      .sg-form-row input,
      .sg-form-row textarea {
        width: 100%;
        padding: 12px 14px;
        border: 1px solid var(--sg-border);
        border-radius: 10px;
        background: #fff;
        font-family: inherit;
        font-size: 1rem;
        color: var(--sg-ink);
        transition: border-color 0.2s ease, box-shadow 0.2s ease;
      }

      .sg-form-row input:focus,
      .sg-form-row textarea:focus {
        outline: none;
        border-color: var(--sg-gold);
        box-shadow: 0 0 0 3px rgba(156, 123, 73, 0.14);
      }

      .sg-submit-btn {
        width: 100%;
        margin-top: 6px;
      }

      .sg-mini-flame {
        width: 9px;
        height: 14px;
        border-radius: 50% 50% 35% 35%;
        background: radial-gradient(circle at 50% 70%, #fff6d1 0%, #f5b44c 55%, #d97706 100%);
        display: inline-block;
        animation: sgFlicker 1.4s ease-in-out infinite alternate;
      }

      .sg-success-box {
        max-width: 480px;
        margin: 0 auto 48px;
        background: var(--sg-surface);
        border: 1px solid var(--sg-gold-soft);
        border-radius: 18px;
        padding: 36px 28px;
        text-align: center;
      }

      .sg-success-box h3 {
        font-family: "Frank Ruhl Libre", serif;
        font-size: 1.5rem;
        margin: 14px 0 8px;
      }

      .sg-success-box p {
        color: var(--sg-ink-soft);
        margin: 0 0 20px;
      }

      .sg-candles-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 20px;
      }

      .sg-candle-card {
        background: var(--sg-surface);
        border: 1px solid var(--sg-border);
        border-radius: 16px;
        padding: 24px;
        box-shadow: 0 8px 24px rgba(26, 36, 51, 0.04);
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .sg-candle-top {
        display: flex;
        align-items: center;
        gap: 14px;
      }

      .sg-candle-icon {
        position: relative;
        width: 28px;
        height: 44px;
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-end;
      }

      .sg-candle-icon-lg {
        margin: 0 auto;
        transform: scale(1.25);
      }

      .sg-flame {
        width: 10px;
        height: 18px;
        border-radius: 50% 50% 35% 35%;
        background: radial-gradient(circle at 50% 72%, #fff8dc 0%, #f5b952 55%, #d67d1e 100%);
        box-shadow: 0 0 14px rgba(245, 185, 82, 0.65);
        margin-bottom: 2px;
        animation: sgFlicker 1.5s ease-in-out infinite alternate;
      }

      .sg-wax {
        width: 16px;
        height: 22px;
        border-radius: 3px 3px 4px 4px;
        background: linear-gradient(90deg, #e7dfd2 0%, #fffdf9 45%, #ded4c3 100%);
        border: 1px solid rgba(26, 36, 51, 0.08);
      }

      @keyframes sgFlicker {
        0% {
          transform: scale(1) rotate(-2deg);
          opacity: 0.94;
        }
        100% {
          transform: scale(1.08, 0.95) rotate(2deg);
          opacity: 1;
        }
      }

      .sg-candle-meta h4 {
        margin: 0;
        font-size: 1.05rem;
        font-weight: 700;
        color: var(--sg-ink);
      }

      .sg-candle-meta time {
        font-size: 0.82rem;
        color: var(--sg-gold);
      }

      .sg-candle-msg {
        margin: 0;
        color: var(--sg-ink-soft);
        font-size: 0.96rem;
        line-height: 1.7;
        white-space: pre-line;
      }

      .sg-read-more {
        align-self: flex-start;
        background: none;
        border: none;
        padding: 0;
        color: var(--sg-gold);
        font-size: 0.88rem;
        font-weight: 500;
        cursor: pointer;
      }

      .sg-read-more:hover {
        text-decoration: underline;
      }

      .sg-pagination {
        margin-top: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 18px;
      }

      .sg-page-btn {
        background: var(--sg-surface);
        border: 1px solid var(--sg-border);
        border-radius: 999px;
        padding: 8px 20px;
        font-size: 0.92rem;
        color: var(--sg-ink);
        cursor: pointer;
        transition: all 0.2s ease;
      }

      .sg-page-btn:hover:not(:disabled) {
        border-color: var(--sg-gold);
        color: var(--sg-gold);
      }

      .sg-page-btn:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .sg-page-status {
        font-size: 0.9rem;
        color: var(--sg-ink-soft);
      }

      /* Footer */
      .sg-footer {
        background: var(--sg-ink);
        color: rgba(246, 242, 234, 0.88);
        padding: 44px 0;
        text-align: center;
      }

      .sg-footer-title {
        font-family: "Frank Ruhl Libre", serif;
        font-size: 1.35rem;
        color: #f6f2ea;
        margin: 0 0 6px;
      }

      .sg-footer-note {
        margin: 0 0 16px;
        font-size: 0.95rem;
        color: rgba(246, 242, 234, 0.72);
      }

      .sg-footer-fb {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: #dfc08c;
        text-decoration: none;
        font-size: 0.94rem;
      }

      .sg-footer-fb:hover {
        text-decoration: underline;
      }

      /* Lightbox */
      .sg-lightbox {
        position: fixed;
        inset: 0;
        z-index: 1200;
        background: rgba(15, 21, 30, 0.92);
        backdrop-filter: blur(8px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
      }

      .sg-lightbox-inner {
        position: relative;
        max-width: 92vw;
        max-height: 88vh;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .sg-lb-img {
        max-width: 84vw;
        max-height: 80vh;
        object-fit: contain;
        border-radius: 10px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
      }

      .sg-lb-close {
        position: fixed;
        top: 22px;
        left: 26px;
        background: rgba(255, 255, 255, 0.14);
        border: none;
        color: #fff;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        font-size: 1.7rem;
        line-height: 1;
        cursor: pointer;
      }

      .sg-lb-nav {
        position: fixed;
        top: 50%;
        transform: translateY(-50%);
        background: rgba(255, 255, 255, 0.14);
        border: none;
        color: #fff;
        width: 48px;
        height: 48px;
        border-radius: 50%;
        font-size: 1.4rem;
        cursor: pointer;
      }

      .sg-lb-prev {
        right: 20px;
      }

      .sg-lb-next {
        left: 20px;
      }

      .sg-lb-counter {
        position: fixed;
        bottom: 22px;
        left: 50%;
        transform: translateX(-50%);
        color: rgba(255, 255, 255, 0.85);
        font-size: 0.92rem;
        background: rgba(0, 0, 0, 0.45);
        padding: 5px 14px;
        border-radius: 999px;
      }

      /* Responsive */
      @media (max-width: 960px) {
        .sg-hero-grid {
          grid-template-columns: 1fr;
          text-align: center;
          gap: 36px;
        }

        .sg-years-row,
        .sg-hero-actions {
          justify-content: center;
        }

        .sg-lead {
          margin-left: auto;
          margin-right: auto;
        }

        .sg-facts-band {
          grid-template-columns: repeat(2, 1fr);
        }

        .sg-fact-item {
          border-left: none;
          padding-left: 0;
        }

        .sg-about-layout {
          grid-template-columns: 1fr;
        }

        .sg-gallery-grid {
          grid-template-columns: repeat(2, 1fr);
        }

        .sg-candles-grid {
          grid-template-columns: repeat(2, 1fr);
        }
      }

      @media (max-width: 768px) {
        .sg-menu-btn {
          display: flex;
        }

        .sg-nav-links {
          position: fixed;
          top: 74px;
          right: 0;
          left: 0;
          background: #fbf9f5;
          border-bottom: 1px solid var(--sg-border);
          flex-direction: column;
          padding: 20px 24px 28px;
          gap: 16px;
          transform: translateY(-120%);
          opacity: 0;
          pointer-events: none;
          transition: all 0.25s ease;
        }

        .sg-nav-links.open {
          transform: translateY(0);
          opacity: 1;
          pointer-events: auto;
          box-shadow: 0 18px 40px rgba(26, 36, 51, 0.12);
        }

        .sg-fb-label {
          display: inline;
        }

        .sg-section {
          padding: 64px 0;
        }

        .sg-chapter {
          grid-template-columns: 1fr;
          gap: 12px;
          padding: 22px;
        }

        .sg-candles-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class DesignStoneGoldComponent implements OnInit, OnDestroy {
  readonly content = MEMORIAL_CONTENT;
  safeVimeoUrl: SafeResourceUrl;
  isScrolled = false;
  mobileMenuOpen = false;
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
    this.mobileMenuOpen = false;
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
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

  getCandleMessage(msg: string, i: number): string {
    if (!this.isLong(msg) || this.expanded[this.pageKey(i)]) {
      return msg;
    }
    return msg.slice(0, 130) + "...";
  }

  toggleExpand(i: number): void {
    const key = this.pageKey(i);
    this.expanded[key] = !this.expanded[key];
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
