import { Component, HostListener, OnDestroy, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";
import { Subscription } from "rxjs";
import { MEMORIAL_CONTENT } from "../memorial-content.data";
import { MemorialCandleService } from "../memorial-candle.service";
import { Candle } from "../../interfaces/candle.interface";

@Component({
  selector: "app-design-combined",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="cb-root" dir="rtl">
      <!-- Navbar (Original structure: brand, Facebook link, nav items — Candlelight dark/amber styling) -->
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
            <a href="#cb-gallery" (click)="scrollTo($event, 'cb-gallery')">גלריה</a>
            <a href="#cb-videos" (click)="scrollTo($event, 'cb-videos')">סרטונים</a>
            <a href="#cb-battle-story" (click)="scrollTo($event, 'cb-battle-story')">סיפור הגבורה</a>
            <a href="#cb-candles" class="cb-nav-candle" (click)="scrollTo($event, 'cb-candles')">הדלקת נר</a>
          </nav>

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
      </header>

      <!-- Hero Section (Original 2-column layout with iconic pop-out circular portrait, in Candlelight palette) -->
      <section id="cb-hero" class="cb-hero">
        <div class="cb-hero-glow" aria-hidden="true"></div>
        <div class="cb-container cb-hero-grid">
          <div class="cb-hero-visual">
            <div class="cb-portrait-circle">
              <div class="cb-circle-halo" aria-hidden="true"></div>
              <img [src]="content.heroCutoutImage" [alt]="content.shortName" class="cb-hero-image" />
            </div>
          </div>

          <div class="cb-hero-text">
            <h1 class="cb-hero-title">{{ content.fullName }}</h1>
            <p class="cb-hero-subtitle">{{ content.heroSubtitle }}</p>
            <div class="cb-hero-details">
              <p class="cb-hero-years">1983 – 2002</p>
              <p class="cb-hero-tagline">{{ content.heroTagline }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- About Section (Original staggered diagonal 2-block layout in Candlelight dark/amber tones) -->
      <section id="cb-about" class="cb-section cb-about-section">
        <div class="cb-container">
          <div class="cb-about-stagger">
            <div class="cb-about-slot cb-slot-right">
              <div class="cb-parchment-card">
                <div class="cb-card-accent" aria-hidden="true"></div>
                <p>{{ content.aboutParagraphs[0] }}</p>
              </div>
            </div>

            <div class="cb-about-spacer" aria-hidden="true"></div>
            <div class="cb-about-spacer" aria-hidden="true"></div>

            <div class="cb-about-slot cb-slot-left">
              <div class="cb-parchment-card">
                <div class="cb-card-accent" aria-hidden="true"></div>
                <p>{{ content.aboutParagraphs[1] }}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Gallery Section (Original 3-column desktop grid + collapsible mobile view, with enhanced Lightbox) -->
      <section id="cb-gallery" class="cb-section cb-section-deep">
        <div class="cb-container">
          <h2 class="cb-section-title">גלריית תמונות</h2>

          <!-- Desktop 3-column grid (original layout) -->
          <div class="cb-desktop-gallery">
            <button
              type="button"
              class="cb-photo-card"
              *ngFor="let photo of galleryPhotos; let idx = index"
              (click)="openLightbox(idx)"
              [attr.aria-label]="'פתח ' + photo.alt"
            >
              <img [src]="photo.src" [alt]="photo.alt" loading="lazy" />
            </button>
          </div>

          <!-- Mobile collapsible gallery (original behavior) -->
          <div class="cb-mobile-gallery">
            <button
              type="button"
              class="cb-photo-card cb-mobile-first"
              (click)="openLightbox(0)"
              [attr.aria-label]="'פתח ' + galleryPhotos[0].alt"
            >
              <img [src]="galleryPhotos[0].src" [alt]="galleryPhotos[0].alt" />
            </button>

            <div class="cb-mobile-rest" *ngIf="!mobileGalleryCollapsed">
              <button
                type="button"
                class="cb-photo-card"
                *ngFor="let photo of galleryPhotos.slice(1); let idx = index"
                (click)="openLightbox(idx + 1)"
                [attr.aria-label]="'פתח ' + photo.alt"
              >
                <img [src]="photo.src" [alt]="photo.alt" loading="lazy" />
              </button>
            </div>

            <div class="cb-mobile-toggle-wrap">
              <button
                type="button"
                class="cb-toggle-btn"
                (click)="toggleMobileGallery()"
                [attr.aria-expanded]="!mobileGalleryCollapsed"
              >
                <span>{{ mobileGalleryCollapsed ? "הצג את כל התמונות" : "הצג פחות תמונות" }}</span>
                <span class="cb-chevron" [class.open]="!mobileGalleryCollapsed" aria-hidden="true"></span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Videos Section (Original centered single Vimeo memorial video in Candlelight cinema frame) -->
      <section id="cb-videos" class="cb-section">
        <div class="cb-container">
          <h2 class="cb-section-title">סרטון הנצחה</h2>
          <div class="cb-video-wrap">
            <div class="cb-video-aspect">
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

      <!-- Battle Story Section (Original single cohesive flowing narrative sheet, in Candlelight palette) -->
      <section id="cb-battle-story" class="cb-section cb-section-deep">
        <div class="cb-container">
          <div class="cb-story-sheet">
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
      </section>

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
              <h4>{{ candle.submitterName || "אורח/ת" }}</h4>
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

      <!-- Footer (Original concise centered footer in Candlelight dark styling) -->
      <footer class="cb-footer">
        <div class="cb-container">
          <p class="cb-footer-text">{{ content.footerText }}</p>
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
          <img [src]="galleryPhotos[lightboxIndex].src" [alt]="galleryPhotos[lightboxIndex].alt" />
          <button type="button" class="cb-lb-arrow cb-lb-next" (click)="nextPhoto()" aria-label="תמונה הבאה">
            &#8592;
          </button>
          <span class="cb-lb-count">{{ lightboxIndex + 1 }} / {{ galleryPhotos.length }}</span>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .cb-root {
        --cb-bg: #0c1017;
        --cb-bg-deep: #090c11;
        --cb-surface: #141a24;
        --cb-surface-warm: #191f2a;
        --cb-amber: #e2a753;
        --cb-amber-soft: rgba(226, 167, 83, 0.24);
        --cb-text: #f1ece3;
        --cb-muted: #a9b1be;
        --cb-border: rgba(241, 236, 227, 0.11);
        font-family: "Assistant", "Heebo", "Segoe UI", Arial, sans-serif;
        background-color: var(--cb-bg);
        color: var(--cb-text);
        min-height: 100vh;
        text-align: right;
        line-height: 1.75;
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
        background: rgba(12, 16, 23, 0.84);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border-bottom: 1px solid rgba(241, 236, 227, 0.08);
        transition: background-color 0.25s ease, box-shadow 0.25s ease;
      }

      .cb-navbar.scrolled {
        background: rgba(10, 14, 20, 0.96);
        box-shadow: 0 6px 24px rgba(0, 0, 0, 0.4);
      }

      .cb-nav-inner {
        height: 70px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
      }

      .cb-nav-right {
        display: flex;
        align-items: center;
        gap: 14px;
      }

      .cb-brand {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        text-decoration: none;
        color: #f8f4ec;
        font-family: "Frank Ruhl Libre", serif;
        font-weight: 700;
        font-size: 1.4rem;
      }

      .cb-brand-flame {
        width: 8px;
        height: 14px;
        border-radius: 50% 50% 35% 35%;
        background: radial-gradient(circle at 50% 70%, #fff7d6, #e2a753 60%, #c26a19);
        box-shadow: 0 0 10px rgba(226, 167, 83, 0.75);
      }

      .cb-nav-links {
        display: flex;
        align-items: center;
        gap: 24px;
        margin-right: auto;
        margin-left: 20px;
      }

      .cb-nav-links a {
        text-decoration: none;
        color: rgba(241, 236, 227, 0.82);
        font-size: 1rem;
        font-weight: 500;
        transition: color 0.2s ease;
      }

      .cb-nav-links a:hover {
        color: var(--cb-amber);
      }

      .cb-nav-links a.cb-nav-candle {
        color: #0c1017;
        background: var(--cb-amber);
        padding: 6px 16px;
        border-radius: 999px;
        font-weight: 700;
      }

      .cb-nav-links a.cb-nav-candle:hover {
        background: #f0be74;
        color: #0c1017;
      }

      .cb-fb {
        color: rgba(241, 236, 227, 0.85);
        font-size: 1.45rem;
        line-height: 1;
        transition: color 0.2s ease;
      }

      .cb-fb:hover {
        color: var(--cb-amber);
      }

      .cb-toggler {
        display: none;
        width: 40px;
        height: 40px;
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
        padding: 150px 0 88px;
        overflow: hidden;
      }

      .cb-hero-glow {
        position: absolute;
        top: -40px;
        left: 22%;
        width: 560px;
        height: 520px;
        background: radial-gradient(circle, rgba(226, 167, 83, 0.14) 0%, rgba(226, 167, 83, 0.03) 45%, transparent 72%);
        pointer-events: none;
      }

      .cb-hero-grid {
        position: relative;
        display: grid;
        grid-template-columns: 1.05fr 0.95fr;
        align-items: center;
        gap: 48px;
      }

      .cb-hero-title {
        font-family: "Frank Ruhl Libre", serif;
        font-size: clamp(2.8rem, 5vw, 4.1rem);
        font-weight: 700;
        color: #f8f4ec;
        margin: 0 0 20px;
        line-height: 1.12;
      }

      .cb-hero-subtitle {
        font-size: 1.35rem;
        line-height: 1.75;
        color: #c9cfd9;
        margin: 0 0 28px;
        max-width: 580px;
      }

      .cb-hero-details {
        border-right: 2px solid var(--cb-amber);
        padding-right: 16px;
      }

      .cb-hero-years {
        font-family: "Frank Ruhl Libre", serif;
        font-size: 1.35rem;
        font-weight: 700;
        color: var(--cb-amber);
        margin: 0 0 4px;
        direction: ltr;
        unicode-bidi: isolate;
        text-align: right;
      }

      .cb-hero-tagline {
        font-size: 1.12rem;
        color: var(--cb-text);
        margin: 0;
      }

      /* Iconic pop-out circular portrait from original hero */
      .cb-hero-visual {
        display: flex;
        justify-content: center;
        align-items: center;
        padding-top: 34px;
      }

      .cb-portrait-circle {
        position: relative;
        width: 370px;
        height: 370px;
        border-radius: 50%;
        background: radial-gradient(circle at 50% 38%, #222c3d 0%, #121824 72%, #0e131d 100%);
        border: 1.5px solid rgba(226, 167, 83, 0.38);
        box-shadow: 0 0 65px rgba(226, 167, 83, 0.16), inset 0 0 36px rgba(226, 167, 83, 0.08);
        display: flex;
        align-items: flex-end;
        justify-content: center;
      }

      .cb-circle-halo {
        position: absolute;
        inset: -14px;
        border-radius: 50%;
        border: 1px dashed rgba(226, 167, 83, 0.24);
        pointer-events: none;
      }

      .cb-hero-image {
        position: relative;
        width: 84%;
        height: 118%;
        object-fit: contain;
        object-position: bottom center;
        transform: translateY(-2px);
        filter: drop-shadow(0 16px 26px rgba(0, 0, 0, 0.55));
        clip-path: inset(-30% 0 0 0 round 0 0 185px 185px);
      }

      /* Shared Section Styles */
      .cb-section {
        padding: 84px 0;
      }

      .cb-section-deep {
        background: var(--cb-bg-deep);
        border-top: 1px solid var(--cb-border);
        border-bottom: 1px solid var(--cb-border);
      }

      .cb-section-title {
        font-family: "Frank Ruhl Libre", serif;
        font-size: clamp(2rem, 3.4vw, 2.75rem);
        font-weight: 700;
        color: #f8f4ec;
        text-align: center;
        margin: 0 0 38px;
      }

      /* About — Original Staggered Diagonal 2-Block Composition */
      .cb-about-section {
        padding-top: 40px;
      }

      .cb-about-stagger {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 28px 36px;
        align-items: stretch;
      }

      .cb-parchment-card {
        position: relative;
        background: linear-gradient(150deg, #171e2b 0%, #121721 100%);
        border: 1px solid rgba(226, 167, 83, 0.22);
        border-radius: 18px;
        padding: 36px 38px;
        box-shadow: 0 18px 42px rgba(0, 0, 0, 0.34);
      }

      .cb-card-accent {
        width: 44px;
        height: 2px;
        background: var(--cb-amber);
        margin-bottom: 18px;
      }

      .cb-parchment-card p {
        margin: 0;
        font-size: 1.18rem;
        line-height: 1.9;
        color: #ded7cc;
      }

      /* Gallery — Original 3-column desktop grid + collapsible mobile */
      .cb-desktop-gallery {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 24px;
      }

      .cb-mobile-gallery {
        display: none;
      }

      .cb-photo-card {
        border: 1px solid var(--cb-border);
        border-radius: 10px;
        overflow: hidden;
        padding: 0;
        background: var(--cb-surface);
        cursor: pointer;
        height: 300px;
        width: 100%;
        display: block;
      }

      .cb-photo-card img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        filter: brightness(0.94);
        transition: transform 0.35s ease, filter 0.3s ease;
      }

      .cb-photo-card:hover img {
        transform: scale(1.05);
        filter: brightness(1.04);
      }

      .cb-mobile-toggle-wrap {
        margin-top: 22px;
        display: flex;
        justify-content: center;
      }

      .cb-toggle-btn {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        background: var(--cb-surface);
        color: var(--cb-amber);
        border: 1px solid var(--cb-amber-soft);
        border-radius: 12px;
        padding: 12px 26px;
        font-size: 1rem;
        font-weight: 600;
        cursor: pointer;
      }

      .cb-chevron {
        width: 9px;
        height: 9px;
        border-right: 2px solid var(--cb-amber);
        border-bottom: 2px solid var(--cb-amber);
        transform: rotate(45deg);
        transition: transform 0.2s ease;
      }

      .cb-chevron.open {
        transform: rotate(-135deg);
      }

      /* Video — Original centered 9-col Vimeo showcase */
      .cb-video-wrap {
        max-width: 920px;
        margin: 0 auto;
        padding: 12px;
        border-radius: 16px;
        background: var(--cb-surface);
        border: 1px solid rgba(226, 167, 83, 0.22);
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
      }

      .cb-video-aspect {
        position: relative;
        padding-top: 66.67%;
        border-radius: 10px;
        overflow: hidden;
        background: #000;
      }

      .cb-video-aspect iframe {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
      }

      /* Battle Story — Original cohesive single-sheet narrative flow */
      .cb-story-sheet {
        max-width: 920px;
        margin: 0 auto;
        background: linear-gradient(180deg, #161d29 0%, #121722 100%);
        border: 1px solid rgba(226, 167, 83, 0.22);
        border-radius: 20px;
        padding: 52px 56px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
      }

      .cb-story-title {
        margin-bottom: 16px;
      }

      .cb-story-divider {
        width: 64px;
        height: 2px;
        background: var(--cb-amber);
        margin: 0 auto 34px;
        opacity: 0.85;
      }

      .cb-story-body p {
        font-size: 1.16rem;
        line-height: 1.92;
        color: #d6dce5;
        margin: 0 0 22px;
      }

      .cb-story-body p:last-child {
        margin-bottom: 0;
      }

      .cb-medal-callout {
        margin-top: 32px;
        padding: 22px 26px;
        border-radius: 14px;
        background: rgba(226, 167, 83, 0.1);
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
        font-family: "Frank Ruhl Libre", serif;
        font-size: 1.25rem;
        line-height: 1.65;
        color: #f8f4ec;
      }

      /* Candle Sanctuary (Candlelight candle wall & pagination) */
      .cb-sanctuary {
        background: radial-gradient(circle at 50% 0%, rgba(226, 167, 83, 0.09), transparent 55%), var(--cb-bg);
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
        background: #0d121a;
        border: 1px solid var(--cb-border);
        border-radius: 10px;
        padding: 12px 14px;
        color: var(--cb-text);
        font-family: inherit;
        font-size: 1rem;
      }

      .cb-form input:focus,
      .cb-form textarea:focus {
        outline: none;
        border-color: var(--cb-amber);
      }

      .cb-btn-amber {
        background: var(--cb-amber);
        color: #0c1017;
        border: 1px solid var(--cb-amber);
        border-radius: 999px;
        padding: 12px 28px;
        font-size: 1rem;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.22s ease;
      }

      .cb-btn-amber:hover:not(:disabled) {
        background: #f0be74;
        transform: translateY(-1px);
        box-shadow: 0 10px 26px rgba(226, 167, 83, 0.28);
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
        padding: 10px 24px;
        font-size: 0.95rem;
        cursor: pointer;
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
        font-family: "Frank Ruhl Libre", serif;
        margin: 16px 0 18px;
      }

      .cb-candle-wall {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 20px;
      }

      .cb-lit-card {
        background: linear-gradient(180deg, rgba(226, 167, 83, 0.06) 0%, var(--cb-surface) 48%);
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
        background: radial-gradient(circle, rgba(226, 167, 83, 0.42) 0%, transparent 70%);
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
          transform: scale(0.96, 1.02) rotate(-2deg);
        }
        100% {
          transform: scale(1.06, 0.96) rotate(2deg);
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

      .cb-lit-card h4 {
        margin: 0 0 2px;
        font-size: 1.08rem;
        color: #f8f4ec;
      }

      .cb-lit-card time {
        font-size: 0.84rem;
        color: var(--cb-amber);
        margin-bottom: 10px;
      }

      .cb-lit-card p {
        margin: 0;
        font-size: 0.98rem;
        color: #c5ccd8;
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
        background: #070a0f;
        border-top: 1px solid var(--cb-border);
        padding: 32px 0;
        text-align: center;
      }

      .cb-footer-text {
        margin: 0;
        color: var(--cb-muted);
        font-size: 0.98rem;
      }

      /* Lightbox */
      .cb-lightbox {
        position: fixed;
        inset: 0;
        z-index: 1200;
        background: rgba(5, 7, 11, 0.94);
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
        background: rgba(20, 26, 36, 0.85);
        color: #fff;
        font-size: 1.6rem;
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
        background: rgba(20, 26, 36, 0.85);
        color: #fff;
        font-size: 1.3rem;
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
      }

      /* Responsive */
      @media (max-width: 960px) {
        .cb-hero {
          padding: 130px 0 64px;
        }
        .cb-hero-grid {
          grid-template-columns: 1fr;
          text-align: center;
          gap: 36px;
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
        .cb-portrait-circle {
          width: 300px;
          height: 300px;
        }
        .cb-about-stagger {
          grid-template-columns: 1fr;
          gap: 20px;
        }
        .cb-about-spacer {
          display: none;
        }
        .cb-candle-wall {
          grid-template-columns: repeat(2, 1fr);
        }
      }

      @media (max-width: 768px) {
        .cb-toggler {
          display: flex;
        }
        .cb-nav-links {
          position: fixed;
          top: 70px;
          right: 0;
          left: 0;
          margin: 0;
          background: #10151f;
          border-bottom: 1px solid var(--cb-border);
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
        .cb-section {
          padding: 62px 0;
        }
        .cb-desktop-gallery {
          display: none;
        }
        .cb-mobile-gallery {
          display: block;
        }
        .cb-mobile-rest {
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin-top: 16px;
        }
        .cb-photo-card {
          height: auto;
          aspect-ratio: 4 / 3;
        }
        .cb-story-sheet {
          padding: 32px 22px;
        }
        .cb-medal-callout {
          flex-direction: column;
          text-align: center;
          border-right: none;
          border-top: 2px solid var(--cb-amber);
        }
        .cb-candle-wall {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class DesignCombinedComponent implements OnInit, OnDestroy {
  readonly content = MEMORIAL_CONTENT;
  readonly galleryPhotos = MEMORIAL_CONTENT.photos.slice(0, 15);
  safeVimeoUrl: SafeResourceUrl;
  isScrolled = false;
  menuOpen = false;
  mobileGalleryCollapsed = true;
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

  toggleMobileGallery(): void {
    this.mobileGalleryCollapsed = !this.mobileGalleryCollapsed;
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
    this.lightboxIndex = (this.lightboxIndex + 1) % this.galleryPhotos.length;
  }

  prevPhoto(): void {
    if (this.lightboxIndex === null) return;
    this.lightboxIndex =
      (this.lightboxIndex - 1 + this.galleryPhotos.length) % this.galleryPhotos.length;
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
