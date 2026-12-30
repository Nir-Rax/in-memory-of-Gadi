import { Component, ElementRef, QueryList, ViewChildren } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  AMBULANCE_CALLOUT,
  ARCHIVAL_DOCS,
  BATTLE_META,
  BATTLE_NARRATIVE_CHAPTERS,
  BATTLE_TIMELINE,
  BattleTimelineStop,
  FALLEN_SOLDIERS,
  GADI_BACKGROUND,
  MEDAL_CITATION,
  OFFICIAL_SOURCES,
  VERIFIED_QUOTES,
} from "./battle-data";
import { BattleMapComponent } from "./battle-map.component";

@Component({
  selector: "app-beta-battle",
  standalone: true,
  imports: [CommonModule, BattleMapComponent],
  template: `
    <section class="bb-root" dir="rtl" aria-label="סיפור קרב ציר המתפללים - גרסת בטא">
      <div class="bb-container">
        <!-- Discreet Beta Edition Line -->
        <div class="bb-beta-note">
          <span>מהדורת בטא לתצוגה מקדימה - אזור סיפור הקרב</span>
        </div>

        <!-- 1. Editorial Opening Spread -->
        <header class="bb-hero">
          <div class="bb-hero-text">
            <p class="bb-kicker">{{ meta.kicker }}</p>
            <h2 class="bb-title">{{ meta.title }}</h2>
            <p class="bb-lead">{{ meta.lead }}</p>

            <dl class="bb-ledger">
              <div class="bb-ledger-item" *ngFor="let item of meta.ledger">
                <dt>{{ item.label }}</dt>
                <dd>{{ item.value }}</dd>
              </div>
            </dl>
          </div>

          <figure class="bb-portrait-frame">
            <div class="bb-portrait-inner">
              <img
                [src]="portraitSrc"
                [alt]="meta.portraitAlt"
                [class.bb-portrait-fallback]="usingFallbackPortrait"
                (error)="onPortraitError()"
              />
            </div>
            <figcaption>{{ meta.portraitCaption }}</figcaption>
          </figure>
        </header>

        <hr class="bb-rule" />

        <!-- 2. Before That Night -->
        <section class="bb-block" aria-labelledby="bb-bg-heading">
          <div class="bb-section-head">
            <span class="bb-eyebrow">רקע מבצעי ואישי</span>
            <h3 id="bb-bg-heading" class="bb-h3">{{ background.heading }}</h3>
          </div>

          <div class="bb-bg-grid">
            <div class="bb-prose">
              <p *ngFor="let p of background.paragraphs">{{ p }}</p>
            </div>
            <aside class="bb-pullquote">
              <blockquote>{{ background.pullQuote.text }}</blockquote>
              <cite>{{ background.pullQuote.attribution }}</cite>
            </aside>
          </div>
        </section>

        <hr class="bb-rule" />

        <!-- 3. Interactive Timeline + Synced Vector SVG Map -->
        <section class="bb-block" aria-labelledby="bb-timeline-heading">
          <div class="bb-section-head">
            <span class="bb-eyebrow">18:55 עד 23:00 - שחזור כרונולוגי</span>
            <h3 id="bb-timeline-heading" class="bb-h3">ציר הזמן ומפת הקרב</h3>
          </div>

          <!-- Mobile horizontal chip bar + stepper -->
          <div class="bb-mobile-controls">
            <div class="bb-chips" role="tablist" aria-label="תחנות בציר הזמן">
              <button
                #chipBtn
                type="button"
                role="tab"
                class="bb-chip"
                *ngFor="let stop of timeline"
                [class.active]="stop.id === activeStopId"
                [class.jeep]="stop.isJeep751"
                [attr.aria-selected]="stop.id === activeStopId"
                (click)="selectStop(stop.id)"
              >
                <span class="bb-chip-time">{{ stop.time }}</span>
                <span class="bb-chip-badge" *ngIf="stop.badge">{{ stop.badge }}</span>
              </button>
            </div>
          </div>

          <div class="bb-sync-grid">
            <!-- Right column (RTL): desktop interactive list -->
            <div class="bb-timeline-list" role="tablist" aria-label="תחנות הקרב">
              <button
                type="button"
                role="tab"
                class="bb-stop"
                *ngFor="let stop of timeline"
                [class.active]="stop.id === activeStopId"
                [class.jeep]="stop.isJeep751"
                [attr.aria-selected]="stop.id === activeStopId"
                (click)="selectStop(stop.id)"
              >
                <div class="bb-stop-head">
                  <span class="bb-stop-time">{{ stop.time }}</span>
                  <span class="bb-stop-badge" *ngIf="stop.badge">{{ stop.badge }}</span>
                </div>
                <h4 class="bb-stop-title">{{ stop.title }}</h4>
                <p class="bb-stop-summary" *ngIf="stop.id === activeStopId">{{ stop.summary }}</p>
                <blockquote class="bb-stop-quote" *ngIf="stop.id === activeStopId && stop.quote">
                  {{ stop.quote }}
                </blockquote>
              </button>
            </div>

            <!-- Left column (RTL): sticky schematic SVG map + stepper -->
            <div class="bb-map-col">
              <div class="bb-stepper">
                <button
                  type="button"
                  class="bb-step-btn"
                  (click)="prevStop()"
                  [disabled]="activeIndex === 0"
                  aria-label="תחנה קודמת"
                >
                  הקודם
                </button>
                <span class="bb-step-count">תחנה {{ activeIndex + 1 }} מתוך {{ timeline.length }}</span>
                <button
                  type="button"
                  class="bb-step-btn"
                  (click)="nextStop()"
                  [disabled]="activeIndex >= timeline.length - 1"
                  aria-label="תחנה הבאה"
                >
                  הבא
                </button>
              </div>

              <app-battle-map
                [activeStop]="activeStop"
                [stops]="timeline"
                (selectStop)="selectStop($event)"
              ></app-battle-map>

              <!-- Mobile active station full card directly below map -->
              <article class="bb-mobile-detail">
                <div class="bb-stop-head">
                  <span class="bb-stop-time">{{ activeStop.time }}</span>
                  <span class="bb-stop-badge" *ngIf="activeStop.badge">{{ activeStop.badge }}</span>
                </div>
                <h4 class="bb-mobile-detail-title">{{ activeStop.title }}</h4>
                <p class="bb-mobile-detail-text">{{ activeStop.summary }}</p>
                <blockquote class="bb-stop-quote" *ngIf="activeStop.quote">{{ activeStop.quote }}</blockquote>
              </article>
            </div>
          </div>
        </section>

        <hr class="bb-rule" />

        <!-- 4. Full Documentary Battle Narrative -->
        <section class="bb-block" aria-labelledby="bb-narrative-heading">
          <div class="bb-section-head">
            <span class="bb-eyebrow">תיעוד מלא</span>
            <h3 id="bb-narrative-heading" class="bb-h3">סיפור הקרב וגבורת ג'יפ 751</h3>
          </div>

          <div class="bb-chapters">
            <article class="bb-chapter" *ngFor="let ch of chapters">
              <div class="bb-chapter-side">
                <span class="bb-chapter-num">{{ ch.num }}</span>
                <h4 class="bb-chapter-title">{{ ch.title }}</h4>
              </div>
              <div class="bb-chapter-body bb-prose">
                <p *ngFor="let para of ch.paragraphs">{{ para }}</p>
                <div class="bb-callout" *ngIf="ch.num === '03'">
                  <span class="bb-callout-label">{{ ambulance.label }}</span>
                  <p>{{ ambulance.text }}</p>
                  <blockquote>{{ ambulance.quote }}</blockquote>
                </div>
              </div>
            </article>
          </div>
        </section>

        <hr class="bb-rule" />

        <!-- 5. Official Medal of Courage (2004) -->
        <section class="bb-block" aria-labelledby="bb-medal-heading">
          <div class="bb-medal-panel">
            <div class="bb-medal-top">
              <span class="bb-eyebrow">{{ medal.date }}</span>
              <h3 id="bb-medal-heading" class="bb-h3">{{ medal.title }}</h3>
              <p class="bb-medal-meta">{{ medal.presenter }} - {{ medal.recipients }}</p>
            </div>

            <div class="bb-medal-block">
              <span class="bb-medal-label">{{ medal.reasonLabel }}</span>
              <p class="bb-medal-reason">{{ medal.reason }}</p>
            </div>

            <div class="bb-medal-block">
              <span class="bb-medal-label">{{ medal.descriptionLabel }}</span>
              <p class="bb-medal-desc">{{ medal.description }}</p>
            </div>

            <p class="bb-medal-footnote">{{ medal.footnote }}</p>

            <a class="bb-ext-link" [href]="medal.sourceUrl" target="_blank" rel="noopener noreferrer">
              לצפייה בתעודת העיטור באתר הגבורה
            </a>
          </div>
        </section>

        <hr class="bb-rule" />

        <!-- 6. The 12 Fallen Memorial Roll -->
        <section class="bb-block" aria-labelledby="bb-fallen-heading">
          <div class="bb-section-head">
            <span class="bb-eyebrow">4 לוחמי צה"ל, 5 לוחמי מג"ב ו-3 חברי כיתת הכוננות של קריית ארבע</span>
            <h3 id="bb-fallen-heading" class="bb-h3">שנים עשר הנופלים בקרב ציר המתפללים</h3>
            <p class="bb-section-sub">בנוסף נפצעו בקרב 18 לוחמים ואזרחים לפי תחקיר פיקוד המרכז.</p>
          </div>

          <!-- Desktop editorial table -->
          <div class="bb-table-wrap">
            <table class="bb-table">
              <thead>
                <tr>
                  <th scope="col">שם הנופל</th>
                  <th scope="col">דרגה ותפקיד</th>
                  <th scope="col">יחידה</th>
                  <th scope="col">עיטור / ציון</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let s of fallen" [class.bb-row-highlight]="s.highlight">
                  <td class="bb-td-name">{{ s.name }}</td>
                  <td>{{ s.rankRole }}</td>
                  <td>{{ s.unit }}</td>
                  <td class="bb-td-cite">{{ s.citation }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Mobile clean stacked list -->
          <div class="bb-fallen-cards">
            <article class="bb-fallen-card" *ngFor="let s of fallen" [class.bb-row-highlight]="s.highlight">
              <div class="bb-fallen-top">
                <span class="bb-fallen-name">{{ s.name }}</span>
                <span class="bb-fallen-group">{{ s.groupLabel }}</span>
              </div>
              <p class="bb-fallen-meta">{{ s.rankRole }} - {{ s.unit }}</p>
              <p class="bb-fallen-cite" *ngIf="s.citation !== '-'">{{ s.citation }}</p>
            </article>
          </div>
        </section>

        <hr class="bb-rule" />

        <!-- 7. Verified Quotes -->
        <section class="bb-block" aria-labelledby="bb-quotes-heading">
          <div class="bb-section-head">
            <span class="bb-eyebrow">עדויות והערכה</span>
            <h3 id="bb-quotes-heading" class="bb-h3">ציטוטים מאומתים</h3>
          </div>

          <div class="bb-quotes-grid">
            <article class="bb-quote-card" *ngFor="let q of quotes">
              <blockquote>{{ q.text }}</blockquote>
              <div class="bb-quote-attr">
                <span class="bb-quote-speaker">{{ q.speaker }}</span>
                <span class="bb-quote-role">{{ q.role }}</span>
              </div>
            </article>
          </div>
        </section>

        <!-- Archival Documents -->
        <section class="bb-block" *ngIf="visibleDocsCount > 0" aria-labelledby="bb-docs-heading">
          <hr class="bb-rule bb-rule-inner" />
          <div class="bb-section-head">
            <span class="bb-eyebrow">מאוסף המשפחה</span>
            <h3 id="bb-docs-heading" class="bb-h3">תעודות ופריטי ארכיון</h3>
          </div>
          <div class="bb-docs-grid">
            <ng-container *ngFor="let doc of docs">
              <figure class="bb-doc-card" *ngIf="!failedDocs[doc.id]">
                <div class="bb-doc-media">
                  <img [src]="doc.src" [alt]="doc.title" (error)="onDocError(doc.id)" />
                </div>
                <figcaption>
                  <span class="bb-doc-title">{{ doc.title }}</span>
                  <span class="bb-doc-meta">{{ doc.caption }} - {{ doc.date }}</span>
                </figcaption>
              </figure>
            </ng-container>
          </div>
        </section>

        <hr class="bb-rule" />

        <!-- 8. Official Sources -->
        <footer class="bb-sources" aria-labelledby="bb-sources-heading">
          <h3 id="bb-sources-heading" class="bb-sources-title">מקורות רשמיים ועיתונאיים</h3>
          <ol class="bb-sources-list">
            <li *ngFor="let src of sources">
              <a [href]="src.url" target="_blank" rel="noopener noreferrer">
                <span class="bb-src-title">{{ src.title }}</span>
                <span class="bb-src-pub">{{ src.publisher }}</span>
              </a>
            </li>
          </ol>
        </footer>
      </div>
    </section>
  `,
  styles: [
    `
      .bb-root {
        background: #0a0806;
        border-top: 1px solid rgba(224, 214, 200, 0.11);
        border-bottom: 1px solid rgba(224, 214, 200, 0.11);
        padding: 56px 0 84px;
        color: #e0d6c8;
        font-family: "Assistant", "Heebo", "Segoe UI", Arial, sans-serif;
        line-height: 1.78;
        text-align: right;
      }

      .bb-container {
        width: 100%;
        max-width: 1180px;
        margin: 0 auto;
        padding: 0 28px;
      }

      .bb-beta-note {
        margin-bottom: 28px;
        padding-bottom: 12px;
        border-bottom: 1px solid rgba(226, 167, 83, 0.24);
        font-size: 0.82rem;
        color: #e2a753;
        letter-spacing: 0.04em;
      }

      .bb-rule {
        border: none;
        border-top: 1px solid rgba(224, 214, 200, 0.11);
        margin: 56px 0;
      }

      .bb-rule-inner {
        margin: 0 0 48px;
      }

      .bb-eyebrow {
        display: block;
        font-size: 0.84rem;
        color: #e2a753;
        letter-spacing: 0.04em;
        margin-bottom: 8px;
      }

      .bb-kicker {
        margin: 0 0 12px;
        font-size: 0.9rem;
        color: #e2a753;
      }

      .bb-title {
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: clamp(2.1rem, 4.2vw, 3.2rem);
        font-weight: 700;
        line-height: 1.18;
        color: #f3eadc;
        margin: 0 0 20px;
      }

      .bb-h3 {
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: clamp(1.6rem, 2.8vw, 2.15rem);
        font-weight: 700;
        line-height: 1.25;
        color: #e8cea2;
        margin: 0;
      }

      .bb-section-head {
        margin-bottom: 30px;
      }

      .bb-section-sub {
        margin: 10px 0 0;
        font-size: 0.96rem;
        color: #a69888;
      }

      /* 1. Opening spread */
      .bb-hero {
        display: grid;
        grid-template-columns: minmax(0, 1.45fr) minmax(260px, 0.72fr);
        gap: 48px;
        align-items: center;
      }

      .bb-lead {
        margin: 0 0 28px;
        font-size: 1.14rem;
        line-height: 1.85;
        color: #d7ccbe;
        max-width: 660px;
      }

      .bb-ledger {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 16px;
        margin: 0;
        padding: 18px 0 0;
        border-top: 1px solid rgba(224, 214, 200, 0.14);
      }

      .bb-ledger-item dt {
        font-size: 0.78rem;
        color: #a69888;
        margin-bottom: 4px;
      }

      .bb-ledger-item dd {
        margin: 0;
        font-size: 0.95rem;
        font-weight: 600;
        color: #e8cea2;
        font-variant-numeric: tabular-nums;
      }

      .bb-portrait-frame {
        margin: 0;
      }

      .bb-portrait-inner {
        border: 1px solid rgba(224, 214, 200, 0.22);
        padding: 8px;
        background: #14100d;
      }

      .bb-portrait-inner img {
        display: block;
        width: 100%;
        aspect-ratio: 3 / 4;
        object-fit: cover;
        object-position: center bottom;
        filter: sepia(0.06) contrast(1.04) brightness(0.91);
      }

      .bb-portrait-inner img.bb-portrait-fallback {
        object-position: center 18%;
        filter: grayscale(100%) contrast(1.08) brightness(0.92);
      }

      .bb-portrait-frame figcaption {
        margin-top: 10px;
        font-size: 0.84rem;
        color: #a69888;
        text-align: center;
      }

      /* 2. Background */
      .bb-bg-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.45fr) minmax(250px, 0.75fr);
        gap: 44px;
        align-items: start;
      }

      .bb-prose p {
        margin: 0 0 18px;
        font-size: 1.04rem;
        line-height: 1.85;
        color: #dcd1c2;
      }

      .bb-prose p:last-child {
        margin-bottom: 0;
      }

      .bb-pullquote {
        padding: 22px 24px 22px 0;
        border-right: 2px solid #e2a753;
      }

      .bb-pullquote blockquote {
        margin: 0 0 12px;
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.28rem;
        line-height: 1.62;
        color: #e8cea2;
      }

      .bb-pullquote cite {
        font-style: normal;
        font-size: 0.86rem;
        color: #a69888;
      }

      /* 3. Timeline + Map */
      .bb-mobile-controls,
      .bb-mobile-detail {
        display: none;
      }

      .bb-sync-grid {
        display: grid;
        grid-template-columns: minmax(0, 0.88fr) minmax(0, 1.12fr);
        gap: 32px;
        align-items: start;
      }

      .bb-timeline-list {
        display: flex;
        flex-direction: column;
        border-top: 1px solid rgba(224, 214, 200, 0.12);
      }

      .bb-stop {
        display: block;
        width: 100%;
        text-align: right;
        background: transparent;
        border: none;
        border-bottom: 1px solid rgba(224, 214, 200, 0.1);
        border-right: 2px solid transparent;
        padding: 15px 16px 15px 12px;
        color: #d2c6b6;
        cursor: pointer;
        transition: background-color 0.2s ease, border-color 0.2s ease;
      }

      .bb-stop:hover {
        background: rgba(224, 214, 200, 0.03);
      }

      .bb-stop.active {
        background: #16110e;
        border-right-color: #e2a753;
      }

      .bb-stop-head {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 4px;
      }

      .bb-stop-time {
        font-size: 0.84rem;
        font-weight: 700;
        color: #a69888;
        direction: ltr;
        unicode-bidi: isolate;
        font-variant-numeric: tabular-nums;
      }

      .bb-stop.active .bb-stop-time,
      .bb-stop.jeep .bb-stop-time {
        color: #e2a753;
      }

      .bb-stop-badge {
        font-size: 0.75rem;
        font-weight: 600;
        color: #e2a753;
        border: 1px solid rgba(226, 167, 83, 0.42);
        padding: 1px 8px;
        border-radius: 999px;
      }

      .bb-stop-title {
        margin: 0;
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.06rem;
        font-weight: 700;
        color: #e0d6c8;
      }

      .bb-stop.active .bb-stop-title {
        color: #f3eadc;
      }

      .bb-stop-summary {
        margin: 10px 0 0;
        font-size: 0.94rem;
        line-height: 1.72;
        color: #d2c6b6;
      }

      .bb-stop-quote {
        margin: 12px 0 0;
        padding-right: 12px;
        border-right: 2px solid rgba(226, 167, 83, 0.55);
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.04rem;
        color: #e8cea2;
      }

      .bb-map-col {
        position: sticky;
        top: 76px;
      }

      .bb-stepper {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 10px;
      }

      .bb-step-btn {
        background: transparent;
        color: #e0d6c8;
        border: 1px solid rgba(224, 214, 200, 0.2);
        border-radius: 4px;
        padding: 6px 14px;
        font-size: 0.86rem;
        cursor: pointer;
        transition: border-color 0.2s ease, color 0.2s ease;
      }

      .bb-step-btn:hover:not(:disabled) {
        border-color: #e2a753;
        color: #e2a753;
      }

      .bb-step-btn:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }

      .bb-step-count {
        font-size: 0.84rem;
        color: #a69888;
        font-variant-numeric: tabular-nums;
      }

      /* 4. Narrative Chapters */
      .bb-chapters {
        display: flex;
        flex-direction: column;
        gap: 36px;
      }

      .bb-chapter {
        display: grid;
        grid-template-columns: minmax(190px, 0.34fr) minmax(0, 1fr);
        gap: 32px;
        padding-top: 24px;
        border-top: 1px solid rgba(224, 214, 200, 0.08);
      }

      .bb-chapter:first-child {
        padding-top: 0;
        border-top: none;
      }

      .bb-chapter-num {
        display: block;
        font-size: 0.82rem;
        font-weight: 700;
        color: #e2a753;
        font-variant-numeric: tabular-nums;
        margin-bottom: 6px;
      }

      .bb-chapter-title {
        margin: 0;
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.32rem;
        font-weight: 700;
        color: #e8cea2;
        line-height: 1.32;
      }

      .bb-callout {
        margin-top: 22px;
        padding: 20px 22px;
        background: #14100d;
        border: 1px solid rgba(226, 167, 83, 0.2);
        border-right: 3px solid #e2a753;
      }

      .bb-callout-label {
        display: block;
        font-size: 0.8rem;
        color: #e2a753;
        margin-bottom: 8px;
      }

      .bb-callout p {
        margin: 0 0 10px;
        font-size: 0.98rem;
        color: #dcd1c2;
      }

      .bb-callout blockquote {
        margin: 0;
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.15rem;
        line-height: 1.58;
        color: #e8cea2;
      }

      /* 5. Medal of Courage */
      .bb-medal-panel {
        max-width: 880px;
        margin: 0 auto;
        padding: 40px 44px;
        background: #130f0c;
        border: 1px solid rgba(226, 167, 83, 0.34);
      }

      .bb-medal-top {
        padding-bottom: 22px;
        margin-bottom: 24px;
        border-bottom: 1px solid rgba(224, 214, 200, 0.12);
        text-align: center;
      }

      .bb-medal-meta {
        margin: 10px 0 0;
        font-size: 0.94rem;
        color: #b7a796;
      }

      .bb-medal-block {
        margin-bottom: 24px;
      }

      .bb-medal-label {
        display: block;
        font-size: 0.82rem;
        font-weight: 700;
        color: #e2a753;
        margin-bottom: 8px;
      }

      .bb-medal-reason {
        margin: 0;
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.24rem;
        line-height: 1.65;
        color: #f3eadc;
      }

      .bb-medal-desc {
        margin: 0;
        font-size: 1rem;
        line-height: 1.85;
        color: #d7ccbe;
      }

      .bb-medal-footnote {
        margin: 22px 0 20px;
        padding-top: 16px;
        border-top: 1px solid rgba(224, 214, 200, 0.1);
        font-size: 0.88rem;
        line-height: 1.68;
        color: #a69888;
      }

      .bb-ext-link {
        display: inline-block;
        font-size: 0.9rem;
        color: #e2a753;
        text-decoration: none;
        border-bottom: 1px solid rgba(226, 167, 83, 0.45);
        padding-bottom: 2px;
      }

      .bb-ext-link:hover {
        border-bottom-color: #e2a753;
      }

      /* 6. 12 Fallen */
      .bb-table-wrap {
        width: 100%;
        border: 1px solid rgba(224, 214, 200, 0.12);
        background: #120e0b;
      }

      .bb-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.95rem;
      }

      .bb-table th {
        text-align: right;
        padding: 13px 16px;
        font-size: 0.82rem;
        font-weight: 700;
        color: #a69888;
        border-bottom: 1px solid rgba(224, 214, 200, 0.14);
        background: #0e0b09;
      }

      .bb-table td {
        padding: 13px 16px;
        border-bottom: 1px solid rgba(224, 214, 200, 0.08);
        color: #d2c6b6;
      }

      .bb-table tbody tr:last-child td {
        border-bottom: none;
      }

      .bb-td-name {
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.04rem;
        font-weight: 700;
        color: #f3eadc;
        white-space: nowrap;
      }

      .bb-td-cite {
        color: #b7a796;
      }

      .bb-table tbody tr.bb-row-highlight {
        background: rgba(226, 167, 83, 0.06);
      }

      .bb-table tbody tr.bb-row-highlight .bb-td-name {
        border-right: 3px solid #e2a753;
        color: #e8cea2;
      }

      .bb-fallen-cards {
        display: none;
      }

      /* 7. Quotes */
      .bb-quotes-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 24px;
      }

      .bb-quote-card {
        padding: 22px 24px;
        border: 1px solid rgba(224, 214, 200, 0.11);
        background: #120e0b;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 14px;
      }

      .bb-quote-card blockquote {
        margin: 0;
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.12rem;
        line-height: 1.65;
        color: #e8cea2;
      }

      .bb-quote-attr {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding-top: 12px;
        border-top: 1px solid rgba(224, 214, 200, 0.08);
      }

      .bb-quote-speaker {
        font-size: 0.9rem;
        font-weight: 700;
        color: #e0d6c8;
      }

      .bb-quote-role {
        font-size: 0.82rem;
        color: #a69888;
      }

      /* Archival docs */
      .bb-docs-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 20px;
      }

      .bb-doc-card {
        margin: 0;
        display: flex;
        flex-direction: column;
        border: 1px solid rgba(224, 214, 200, 0.14);
        background: #120e0b;
        overflow: hidden;
      }

      .bb-doc-media {
        position: relative;
        width: 100%;
        aspect-ratio: 3 / 4;
        box-sizing: border-box;
        background: #17120e;
        border-bottom: 1px solid rgba(224, 214, 200, 0.08);
        overflow: hidden;
      }

      .bb-doc-media img {
        position: absolute;
        inset: 14px;
        width: calc(100% - 28px);
        height: calc(100% - 28px);
        object-fit: contain;
        display: block;
      }

      .bb-doc-card figcaption {
        padding: 13px 15px;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .bb-doc-title {
        font-size: 0.94rem;
        font-weight: 600;
        color: #e8cea2;
      }

      .bb-doc-meta {
        font-size: 0.82rem;
        color: #a69888;
      }

      /* 8. Sources */
      .bb-sources-title {
        margin: 0 0 16px;
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.24rem;
        color: #e8cea2;
      }

      .bb-sources-list {
        margin: 0;
        padding-right: 20px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        color: #a69888;
        font-size: 0.92rem;
      }

      .bb-sources-list a {
        text-decoration: none;
        display: inline-flex;
        flex-wrap: wrap;
        gap: 8px;
        color: #d2c6b6;
      }

      .bb-sources-list a:hover .bb-src-title {
        color: #e2a753;
        text-decoration: underline;
      }

      .bb-src-pub {
        color: #a69888;
        font-size: 0.84rem;
      }

      /* Responsive */
      @media (max-width: 960px) {
        .bb-hero,
        .bb-bg-grid {
          grid-template-columns: 1fr;
          gap: 28px;
        }
        .bb-portrait-frame {
          max-width: 300px;
          margin: 0 auto;
        }
        .bb-ledger {
          grid-template-columns: repeat(2, 1fr);
        }
        .bb-timeline-list {
          display: none;
        }
        .bb-sync-grid {
          grid-template-columns: 1fr;
          gap: 16px;
        }
        .bb-map-col {
          position: static;
        }
        .bb-mobile-controls {
          display: block;
          margin-bottom: 12px;
        }
        .bb-chips {
          display: flex;
          gap: 8px;
          overflow-x: auto;
          padding-bottom: 6px;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .bb-chips::-webkit-scrollbar {
          display: none;
        }
        .bb-chip {
          flex: 0 0 auto;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 12px;
          border-radius: 999px;
          border: 1px solid rgba(224, 214, 200, 0.16);
          background: #14100d;
          color: #d2c6b6;
          font-size: 0.82rem;
          cursor: pointer;
          white-space: nowrap;
        }
        .bb-chip.jeep {
          border-color: rgba(226, 167, 83, 0.42);
        }
        .bb-chip.active {
          background: #e2a753;
          border-color: #e2a753;
          color: #0e0b09;
          font-weight: 700;
        }
        .bb-chip-time {
          direction: ltr;
          unicode-bidi: isolate;
          font-variant-numeric: tabular-nums;
        }
        .bb-chip-badge {
          font-size: 0.74rem;
          opacity: 0.9;
        }
        .bb-mobile-detail {
          display: block;
          margin-top: 14px;
          padding: 18px 16px;
          background: #14100d;
          border: 1px solid rgba(224, 214, 200, 0.12);
          border-right: 3px solid #e2a753;
        }
        .bb-mobile-detail-title {
          margin: 4px 0 8px;
          font-family: "Frank Ruhl Libre", Georgia, serif;
          font-size: 1.14rem;
          color: #f3eadc;
        }
        .bb-mobile-detail-text {
          margin: 0;
          font-size: 0.96rem;
          line-height: 1.75;
          color: #d2c6b6;
        }
        .bb-chapter {
          grid-template-columns: 1fr;
          gap: 12px;
        }
        .bb-quotes-grid,
        .bb-docs-grid {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 768px) {
        .bb-root {
          padding: 40px 0 60px;
        }
        .bb-container {
          padding: 0 18px;
        }
        .bb-rule {
          margin: 40px 0;
        }
        .bb-medal-panel {
          padding: 26px 20px;
        }
        .bb-medal-reason {
          font-size: 1.1rem;
        }
        .bb-table-wrap {
          display: none;
        }
        .bb-fallen-cards {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .bb-fallen-card {
          padding: 14px 16px;
          background: #120e0b;
          border: 1px solid rgba(224, 214, 200, 0.11);
        }
        .bb-fallen-card.bb-row-highlight {
          background: rgba(226, 167, 83, 0.06);
          border-right: 3px solid #e2a753;
        }
        .bb-fallen-top {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 4px;
        }
        .bb-fallen-name {
          font-family: "Frank Ruhl Libre", Georgia, serif;
          font-size: 1.05rem;
          font-weight: 700;
          color: #f3eadc;
        }
        .bb-fallen-card.bb-row-highlight .bb-fallen-name {
          color: #e8cea2;
        }
        .bb-fallen-group {
          font-size: 0.76rem;
          color: #a69888;
        }
        .bb-fallen-meta {
          margin: 0;
          font-size: 0.88rem;
          color: #d2c6b6;
        }
        .bb-fallen-cite {
          margin: 4px 0 0;
          font-size: 0.82rem;
          color: #e2a753;
        }
      }
    `,
  ],
})
export class BetaBattleComponent {
  readonly meta = BATTLE_META;
  readonly background = GADI_BACKGROUND;
  readonly timeline = BATTLE_TIMELINE;
  readonly chapters = BATTLE_NARRATIVE_CHAPTERS;
  readonly ambulance = AMBULANCE_CALLOUT;
  readonly medal = MEDAL_CITATION;
  readonly fallen = FALLEN_SOLDIERS;
  readonly quotes = VERIFIED_QUOTES;
  readonly docs = ARCHIVAL_DOCS;
  readonly sources = OFFICIAL_SOURCES;

  @ViewChildren("chipBtn") chipButtons?: QueryList<ElementRef<HTMLButtonElement>>;

  activeStopId = BATTLE_TIMELINE[2].id;
  portraitSrc = BATTLE_META.portraitPrimary;
  usingFallbackPortrait = false;
  failedDocs: Record<string, boolean> = {};

  get activeIndex(): number {
    const idx = this.timeline.findIndex((s) => s.id === this.activeStopId);
    return idx >= 0 ? idx : 0;
  }

  get activeStop(): BattleTimelineStop {
    return this.timeline[this.activeIndex];
  }

  get visibleDocsCount(): number {
    return this.docs.filter((doc) => !this.failedDocs[doc.id]).length;
  }

  selectStop(id: string): void {
    this.activeStopId = id;
    this.scrollActiveChipIntoView();
  }

  prevStop(): void {
    if (this.activeIndex > 0) {
      this.activeStopId = this.timeline[this.activeIndex - 1].id;
      this.scrollActiveChipIntoView();
    }
  }

  nextStop(): void {
    if (this.activeIndex < this.timeline.length - 1) {
      this.activeStopId = this.timeline[this.activeIndex + 1].id;
      this.scrollActiveChipIntoView();
    }
  }

  private scrollActiveChipIntoView(): void {
    if (typeof window === "undefined" || window.innerWidth > 960) {
      return;
    }
    setTimeout(() => {
      const btn = this.chipButtons?.get(this.activeIndex)?.nativeElement;
      if (!btn || !btn.parentElement) {
        return;
      }
      const container = btn.parentElement;
      const containerRect = container.getBoundingClientRect();
      const btnRect = btn.getBoundingClientRect();
      const delta =
        btnRect.left + btnRect.width / 2 - (containerRect.left + containerRect.width / 2);
      container.scrollBy({ left: delta, behavior: "smooth" });
    }, 0);
  }

  onPortraitError(): void {
    if (!this.usingFallbackPortrait) {
      this.usingFallbackPortrait = true;
      this.portraitSrc = this.meta.portraitFallback;
    }
  }

  onDocError(id: string): void {
    this.failedDocs[id] = true;
  }
}
