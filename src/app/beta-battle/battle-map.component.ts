import { Component, EventEmitter, Input, Output } from "@angular/core";
import { CommonModule } from "@angular/common";
import { BattleTimelineStop, MapFocusKey } from "./battle-data";

interface CameraPreset {
  x: number;
  y: number;
  s: number;
}

const CAMERA_PRESETS: Record<MapFocusKey, CameraPreset> = {
  "ambush-start": { x: 380, y: 235, s: 1.0 },
  "suweidan-glare": { x: 380, y: 270, s: 1.24 },
  "entry-1": { x: 365, y: 255, s: 1.26 },
  weinberg: { x: 360, y: 220, s: 1.26 },
  "entries-2-4": { x: 395, y: 215, s: 1.18 },
  "entry-5": { x: 335, y: 235, s: 1.14 },
  "liebman-recon": { x: 385, y: 245, s: 1.22 },
  "apc-evac": { x: 395, y: 220, s: 1.22 },
  "flank-end": { x: 380, y: 235, s: 1.0 },
};

@Component({
  selector: "app-battle-map",
  standalone: true,
  imports: [CommonModule],
  template: `
    <figure class="bm-wrap" [class.bm-bare]="bare" [class.bm-fit]="fitViewport" aria-label="מפה סכמטית אינטראקטיבית של קרב ציר המתפללים">
      <div class="bm-head" *ngIf="!bare">
        <span class="bm-head-label">מפה סכמטית</span>
        <span class="bm-head-meta">לחיצה על סימן מדגישה את האזור</span>
      </div>

      <!-- Integrated slim toolbar above SVG (zero overlap with map landmarks at any zoom/width) -->
      <div class="bm-overlay-bar" dir="rtl" *ngIf="showOverlayControls">
        <div class="bm-stage-chip">
          <span class="bm-stage-time">{{ activeStop.time }}</span>
          <span class="bm-stage-badge" *ngIf="activeStop.badge">{{ activeStop.badge }}</span>
        </div>

        <div class="bm-overlay-actions">
          <button
            type="button"
            class="bm-glass-btn"
            (click)="toggleCameraZoom()"
            [attr.aria-pressed]="cameraZoom"
            [attr.aria-label]="cameraZoom ? 'מעבר למבט כולל על המפה' : 'מיקוד אוטומטי באזור הקרב'"
          >
            <i class="fas" [ngClass]="cameraZoom ? 'fa-compress-alt' : 'fa-crosshairs'" aria-hidden="true"></i>
            <span>{{ cameraZoom ? "מבט כולל" : "מיקוד" }}</span>
          </button>
          <button
            type="button"
            class="bm-glass-btn"
            (click)="expandMap.emit()"
            aria-label="הגדלת המפה למסך מלא"
          >
            <i class="fas fa-expand" aria-hidden="true"></i>
            <span>הגדל</span>
          </button>
        </div>
      </div>

      <div class="bm-svg-box">
        <svg
          class="bm-svg"
          viewBox="0 0 760 470"
          role="img"
          aria-label="מפת קרב ציר המתפללים, השער הדרומי, סמטת הגבורה, ג'יפ סווידאן ומסלול ג'יפ 751"
        >
          <defs>
            <radialGradient id="bm-stone-bg" cx="50%" cy="46%" r="68%">
              <stop offset="0%" stop-color="#19130f" />
              <stop offset="65%" stop-color="#120e0b" />
              <stop offset="100%" stop-color="#0d0a08" />
            </radialGradient>
            <linearGradient id="bm-glare-cone" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stop-color="#f7cf86" stop-opacity="0.62" />
              <stop offset="48%" stop-color="#e2a753" stop-opacity="0.24" />
              <stop offset="100%" stop-color="#e2a753" stop-opacity="0.02" />
            </linearGradient>
            <marker id="bm-arrow-brass" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#e2a753" />
            </marker>
            <marker id="bm-arrow-muted" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#c7b8a7" />
            </marker>
            <marker id="bm-arrow-flank" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#92ab97" />
            </marker>
            <clipPath id="bm-clip">
              <rect x="0" y="0" width="760" height="470" />
            </clipPath>
          </defs>

          <!-- Clean dark stone backdrop -->
          <rect x="0" y="0" width="760" height="470" fill="url(#bm-stone-bg)" />

          <!-- Camera group for smooth smart framing -->
          <g clip-path="url(#bm-clip)">
            <g class="bm-camera" [style.transform]="cameraTransform">
              <!-- Surrounding stone compound footprints (Abu Sneina / Jabel Juhar) -->
              <g class="bm-buildings">
                <rect x="196" y="176" width="134" height="92" rx="3" />
                <rect x="196" y="286" width="134" height="96" rx="3" />
                <rect x="424" y="176" width="136" height="92" rx="3" />
                <rect x="424" y="286" width="136" height="96" rx="3" />
                <rect x="196" y="34" width="128" height="58" rx="3" stroke-dasharray="5 4" opacity="0.52" />
                <rect x="430" y="34" width="142" height="58" rx="3" stroke-dasharray="5 4" opacity="0.52" />
              </g>

              <!-- Neighborhood subtle labels (only in wide overview so zoom never clips them) -->
              <g class="bm-layer" [class.bm-hide-zoom]="!isWideView">
                <text x="646" y="268" text-anchor="middle" class="bm-text-subtle">אבו סנינה</text>
                <text x="646" y="289" text-anchor="middle" class="bm-text-subtle">ג'אבל ג'ואר</text>
              </g>

              <!-- Worshippers' Route (Main road) -->
              <rect x="78" y="110" width="644" height="50" fill="#211b15" stroke="rgba(224,214,200,0.24)" stroke-width="1.3" />
              <line x1="88" y1="135" x2="714" y2="135" stroke="rgba(224,214,200,0.16)" stroke-width="1.1" stroke-dasharray="9 9" />

              <!-- Direction to Cave of the Patriarchs -->
              <g class="bm-layer" [class.bm-hide-zoom]="!isWideView">
                <line x1="698" y1="135" x2="634" y2="135" stroke="#c7b8a7" stroke-width="1.6" marker-end="url(#bm-arrow-muted)" />
                <text x="640" y="96" text-anchor="middle" class="bm-text-anchor">כיוון מערת המכפלה</text>
              </g>
              <text x="488" y="140" text-anchor="middle" class="bm-text-road">ציר המתפללים</text>

              <!-- Alley ("Simtat HaGvura") ~30m deep -->
              <rect x="342" y="159" width="70" height="229" fill="#1c1712" stroke="rgba(224,214,200,0.26)" stroke-width="1.3" />
              <line x1="342" y1="160" x2="412" y2="160" stroke="#1c1712" stroke-width="2.2" />
              <!-- Thick stone walls lining alley mouth -->
              <line x1="342" y1="160" x2="342" y2="388" stroke="#78695a" stroke-width="2.2" />
              <line x1="412" y1="160" x2="412" y2="388" stroke="#78695a" stroke-width="2.2" />
              <text x="377" y="411" text-anchor="middle" class="bm-text-heading">"סמטת הגבורה"</text>
              <text x="377" y="430" text-anchor="middle" class="bm-text-subtle bm-layer" [class.bm-hide-zoom]="!isWideView">עומק כ-30 מ'</text>

              <!-- South Gate ("HaPishpesh") - Kiryat Arba -->
              <g class="bm-layer" [class.bm-dim]="!isAny(['ambush-start', 'entry-5', 'flank-end'])">
                <rect x="66" y="72" width="12" height="44" fill="#52483e" stroke="#a69888" stroke-width="1" />
                <rect x="66" y="154" width="12" height="44" fill="#52483e" stroke="#a69888" stroke-width="1" />
                <line x1="72" y1="116" x2="72" y2="154" stroke="#e2a753" stroke-width="2.2" stroke-dasharray="4 3" />
                <g class="bm-layer" [class.bm-hide-zoom]="!isWideView && !isFocused('entry-5')">
                  <text x="148" y="48" text-anchor="middle" class="bm-text-subtle">קריית ארבע</text>
                  <text x="148" y="66" text-anchor="middle" class="bm-text-heading">השער הדרומי ("הפשפש")</text>
                </g>
              </g>

              <!-- Glare cone from Suweidan's stuck jeep -->
              <g class="bm-layer" [class.bm-glare-on]="glareActive" [class.bm-glare-off]="!glareActive">
                <polygon points="363,294 391,294 428,158 326,158" fill="url(#bm-glare-cone)" />
              </g>

              <!-- Enemy Ambush Points (Terracotta muted) -->
              <g
                class="bm-layer bm-hotspot"
                [class.bm-dim]="!isAny(['ambush-start', 'entry-1', 'entry-5', 'liebman-recon', 'flank-end'])"
                (click)="select('ambush-start')"
              >
                <!-- Generous invisible touch target -->
                <circle cx="116" cy="186" r="22" fill="transparent" />
                <circle cx="426" cy="248" r="22" fill="transparent" />
                <circle cx="328" cy="332" r="22" fill="transparent" />

                <!-- Terrorist 1 near South Gate -->
                <circle *ngIf="isFocused('ambush-start') || isFocused('flank-end')" cx="116" cy="186" r="15" class="bm-pulse-terracotta" />
                <circle cx="116" cy="186" r="6.5" fill="#c4624c" stroke="#120e0b" stroke-width="1.6" />
                <g *ngIf="isFocused('ambush-start') || isFocused('flank-end')">
                  <rect x="64" y="201" width="104" height="25" rx="5" class="bm-label-pill" />
                  <text x="116" y="218" text-anchor="middle" class="bm-text-enemy">מוקד מחבל 1</text>
                </g>

                <!-- Ambush 2 East side of alley -->
                <circle *ngIf="isAny(['ambush-start', 'liebman-recon', 'flank-end'])" cx="426" cy="248" r="15" class="bm-pulse-terracotta" />
                <circle cx="426" cy="248" r="6.5" fill="#c4624c" stroke="#120e0b" stroke-width="1.6" />
                <g *ngIf="isAny(['ambush-start', 'liebman-recon', 'flank-end'])">
                  <rect x="438" y="235" width="128" height="25" rx="5" class="bm-label-pill" />
                  <text x="502" y="252" text-anchor="middle" class="bm-text-enemy">מוקד מארב מזרחי</text>
                </g>

                <!-- Ambush 3 West side of alley -->
                <circle *ngIf="isAny(['ambush-start', 'liebman-recon', 'flank-end'])" cx="328" cy="332" r="15" class="bm-pulse-terracotta" />
                <circle cx="328" cy="332" r="6.5" fill="#c4624c" stroke="#120e0b" stroke-width="1.6" />
                <g *ngIf="isAny(['ambush-start', 'liebman-recon', 'flank-end'])">
                  <rect x="188" y="319" width="128" height="25" rx="5" class="bm-label-pill" />
                  <text x="252" y="336" text-anchor="middle" class="bm-text-enemy">מוקד מארב מערבי</text>
                </g>
              </g>

              <!-- Buanish position near gate -->
              <g
                class="bm-layer bm-hotspot"
                [class.bm-dim]="!isAny(['ambush-start', 'entry-5'])"
                (click)="select('entry-5')"
              >
                <circle cx="136" cy="120" r="22" fill="transparent" />
                <rect x="129" y="113" width="14" height="14" transform="rotate(45 136 120)" fill="#e2a753" stroke="#120e0b" stroke-width="1.6" />
                <g *ngIf="isFocused('entry-5')">
                  <rect x="114" y="79" width="128" height="24" rx="5" class="bm-label-pill bm-pill-brass" />
                  <text x="178" y="96" text-anchor="middle" class="bm-text-brass">עמדת יצחק בואניש</text>
                </g>
              </g>

              <!-- Southern flank route (~23:00) -->
              <g class="bm-layer" [class.bm-dim]="!isFocused('flank-end')">
                <path
                  d="M 622 418 Q 520 436 462 390 L 428 342"
                  fill="none"
                  stroke="#92ab97"
                  stroke-width="2.6"
                  stroke-dasharray="7 5"
                  [class.bm-dash-anim]="isFocused('flank-end')"
                  marker-end="url(#bm-arrow-flank)"
                />
                <g *ngIf="isFocused('flank-end')">
                  <rect x="504" y="408" width="192" height="25" rx="5" class="bm-label-pill" />
                  <text x="600" y="425" text-anchor="middle" class="bm-text-flank">איגוף מדרום - גדוד 931</text>
                </g>
              </g>

              <!-- Armored Defender Recon (~19:45) -->
              <g class="bm-layer" [class.bm-dim]="!isFocused('liebman-recon')">
                <path
                  d="M 480 135 L 388 135 Q 377 135 377 152 L 377 224"
                  fill="none"
                  stroke="#c7b8a7"
                  stroke-width="2.6"
                  stroke-dasharray="5 4"
                  [class.bm-dash-anim]="isFocused('liebman-recon')"
                  marker-end="url(#bm-arrow-muted)"
                />
                <g *ngIf="isFocused('liebman-recon')">
                  <rect x="434" y="168" width="154" height="25" rx="5" class="bm-label-pill" />
                  <text x="511" y="185" text-anchor="middle" class="bm-text-main">דיפנדר ממוגן (ליבמן)</text>
                </g>
              </g>

              <!-- APC entry (19:50-21:30) -->
              <g class="bm-layer" [class.bm-dim]="!isFocused('apc-evac')">
                <rect x="364" y="170" width="26" height="36" rx="4" fill="#3a332b" stroke="#e2a753" stroke-width="1.8" />
                <g *ngIf="isFocused('apc-evac')">
                  <circle cx="377" cy="188" r="24" class="bm-pulse-brass" />
                  <rect x="432" y="186" width="152" height="25" rx="5" class="bm-label-pill bm-pill-brass" />
                  <text x="508" y="203" text-anchor="middle" class="bm-text-brass">נגמ"שים ופינוי (20:15)</text>
                </g>
              </g>

              <!-- Jeep 751 Reverse Rescue Route (Entries 2-4) -->
              <g
                class="bm-layer bm-hotspot"
                [class.bm-dim]="!isFocused('entries-2-4')"
                (click)="select('entries-2-4')"
              >
                <path
                  d="M 556 144 L 402 144 Q 391 144 391 158 L 391 278"
                  fill="none"
                  stroke="#e2a753"
                  stroke-width="2.6"
                  stroke-dasharray="7 4"
                  [class.bm-dash-anim]="isFocused('entries-2-4')"
                  marker-end="url(#bm-arrow-brass)"
                />
                <path
                  d="M 363 278 L 363 158 Q 363 144 352 144 L 250 144"
                  fill="none"
                  stroke="#e2a753"
                  stroke-width="2.2"
                  stroke-dasharray="4 4"
                  [class.bm-dash-anim-rev]="isFocused('entries-2-4')"
                  marker-end="url(#bm-arrow-brass)"
                />
                <g *ngIf="isFocused('entries-2-4')">
                  <rect x="432" y="190" width="166" height="25" rx="5" class="bm-label-pill bm-pill-brass" />
                  <text x="515" y="207" text-anchor="middle" class="bm-text-brass">כניסות 2-4 (נסיעה לאחור)</text>
                </g>
              </g>

              <!-- Jeep 751 Entry 1 marker (~20m) -->
              <g
                class="bm-layer bm-hotspot"
                [class.bm-dim]="!isAny(['entry-1', 'entries-2-4'])"
                (click)="select('entry-1')"
              >
                <circle cx="377" cy="264" r="22" fill="transparent" />
                <circle *ngIf="isFocused('entry-1')" cx="377" cy="264" r="18" class="bm-pulse-brass" />
                <circle cx="377" cy="264" r="7.5" fill="#e2a753" stroke="#120e0b" stroke-width="1.8" />
                <g *ngIf="isFocused('entry-1')">
                  <line x1="367" y1="262" x2="324" y2="251" stroke="#e2a753" stroke-width="1.2" stroke-dasharray="3 2" />
                  <rect x="188" y="236" width="136" height="25" rx="5" class="bm-label-pill bm-pill-brass" />
                  <text x="256" y="253" text-anchor="middle" class="bm-text-brass">ג'יפ 751 - כניסה 1</text>
                </g>
              </g>

              <!-- Col. Dror Weinberg marker -->
              <g
                class="bm-layer bm-hotspot"
                [class.bm-dim]="!isFocused('weinberg')"
                (click)="select('weinberg')"
              >
                <circle cx="366" cy="218" r="22" fill="transparent" />
                <circle *ngIf="isFocused('weinberg')" cx="366" cy="218" r="17" class="bm-pulse-brass" />
                <circle cx="366" cy="218" r="6.5" fill="#e8cea2" stroke="#120e0b" stroke-width="1.6" />
                <g *ngIf="isFocused('weinberg')">
                  <line x1="356" y1="216" x2="324" y2="206" stroke="#e8cea2" stroke-width="1.2" stroke-dasharray="3 2" />
                  <rect x="184" y="191" width="140" height="25" rx="5" class="bm-label-pill" />
                  <text x="254" y="208" text-anchor="middle" class="bm-text-heading">אל"ם דרור וינברג</text>
                </g>
              </g>

              <!-- Entry 5 Joint Squad route to Suweidan's jeep -->
              <g
                class="bm-layer bm-hotspot"
                [class.bm-dim]="!isFocused('entry-5')"
                (click)="select('entry-5')"
              >
                <path
                  d="M 142 126 L 358 126 Q 374 126 374 146 L 374 282"
                  fill="none"
                  stroke="#e2a753"
                  stroke-width="3"
                  [class.bm-draw-path]="isFocused('entry-5')"
                  marker-end="url(#bm-arrow-brass)"
                />
              </g>

              <!-- Suweidan & Nov's Stuck Jeep -->
              <g
                class="bm-layer bm-hotspot"
                [class.bm-dim]="!isAny(['suweidan-glare', 'entry-5', 'entry-1', 'entries-2-4'])"
                (click)="select('suweidan-glare')"
              >
                <circle cx="377" cy="316" r="28" fill="transparent" />
                <circle *ngIf="isFocused('suweidan-glare')" cx="377" cy="316" r="28" class="bm-pulse-brass" />
                <g transform="translate(377, 316) rotate(-14)">
                  <rect x="-13" y="-21" width="26" height="42" rx="4" fill="#2d241c" stroke="#e8cea2" stroke-width="1.6" />
                  <rect x="-9" y="-12" width="18" height="10" rx="2" fill="#18120e" />
                  <circle cx="-8" cy="-21" r="3" [attr.fill]="isFocused('entry-5') ? '#7d6c5a' : '#fff3c4'" />
                  <circle cx="8" cy="-21" r="3" [attr.fill]="isFocused('entry-5') ? '#7d6c5a' : '#fff3c4'" />
                </g>
                <!-- Shattered headlights mark on Entry 5 -->
                <g *ngIf="isFocused('entry-5')" transform="translate(377, 293)">
                  <circle cx="0" cy="0" r="15" class="bm-pulse-brass" />
                  <path d="M -8 -6 L 8 6 M 8 -6 L -8 6 M 0 -9 L 0 9" stroke="#f5c97a" stroke-width="2" />
                </g>
                <g *ngIf="isAny(['suweidan-glare', 'entry-5'])">
                  <line x1="395" y1="336" x2="432" y2="352" stroke="#e8cea2" stroke-width="1.2" stroke-dasharray="3 2" />
                  <rect x="432" y="339" width="182" height="26" rx="5" class="bm-label-pill" [class.bm-pill-brass]="isFocused('entry-5')" />
                  <text x="523" y="357" text-anchor="middle" [class]="isFocused('entry-5') ? 'bm-text-brass' : 'bm-text-heading'">{{ stuckJeepLabel }}</text>
                </g>
              </g>
            </g>
          </g>

          <!-- Static orientation helpers (bottom corners — never interfere with floating top buttons) -->
          <g transform="translate(716, 412)" aria-hidden="true">
            <circle cx="0" cy="0" r="15" fill="rgba(13,10,8,0.82)" stroke="rgba(224,214,200,0.22)" stroke-width="1" />
            <path d="M 0 -10 L 3.4 2.5 L 0 -1 L -3.4 2.5 Z" fill="#e2a753" />
            <text x="0" y="29" text-anchor="middle" fill="#b7a796" font-size="12" font-weight="600">צפון</text>
          </g>

          <g transform="translate(26, 438)" aria-hidden="true">
            <rect x="-8" y="-20" width="136" height="32" rx="5" fill="rgba(13,10,8,0.82)" stroke="rgba(224,214,200,0.12)" stroke-width="1" />
            <line x1="6" y1="0" x2="112" y2="0" stroke="#c7b8a7" stroke-width="1.6" />
            <line x1="6" y1="-5" x2="6" y2="5" stroke="#c7b8a7" stroke-width="1.5" />
            <line x1="59" y1="-4" x2="59" y2="4" stroke="#c7b8a7" stroke-width="1.3" />
            <line x1="112" y1="-5" x2="112" y2="5" stroke="#c7b8a7" stroke-width="1.5" />
            <text x="6" y="-8" text-anchor="start" fill="#b7a796" font-size="10.5">0</text>
            <text x="59" y="-8" text-anchor="middle" fill="#b7a796" font-size="10.5">15</text>
            <text x="112" y="-8" text-anchor="end" fill="#b7a796" font-size="10.5">30 מ'</text>
          </g>
        </svg>
      </div>

      <figcaption class="bm-caption" *ngIf="!bare || showLegend">
        <ng-container *ngIf="!bare">
          <div class="bm-caption-top">
            <span class="bm-caption-time">{{ activeStop.time }}</span>
            <span class="bm-caption-title">{{ activeStop.title }}</span>
          </div>
          <p class="bm-caption-text">{{ activeStop.mapCaption }}</p>
        </ng-container>
        <div class="bm-legend" [class.bm-legend-bare]="bare" aria-label="מקרא" *ngIf="showLegend">
          <span class="bm-leg-item"><i class="bm-sw bm-sw-brass"></i> ג'יפ 751 / חילוץ</span>
          <span class="bm-leg-item"><i class="bm-sw bm-sw-cone"></i> אלומת סינוור</span>
          <span class="bm-leg-item"><i class="bm-sw bm-sw-enemy"></i> מוקד מארב</span>
          <span class="bm-leg-item"><i class="bm-sw bm-sw-flank"></i> איגוף מדרום</span>
        </div>
      </figcaption>
    </figure>
  `,
  styles: [
    `
      .bm-wrap {
        margin: 0;
        background: #14100d;
        border: 1px solid rgba(224, 214, 200, 0.14);
        border-radius: 8px;
        overflow: hidden;
      }

      .bm-wrap.bm-bare {
        border: none;
        border-radius: 0;
        background: transparent;
      }

      .bm-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 16px;
        border-bottom: 1px solid rgba(224, 214, 200, 0.1);
        background: #0f0c09;
      }

      .bm-head-label {
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1rem;
        font-weight: 700;
        color: #e8cea2;
      }

      .bm-head-meta {
        font-size: 0.78rem;
        color: #a69888;
      }

      .bm-svg-box {
        position: relative;
        width: 100%;
        background: #0f0c09;
      }

      .bm-overlay-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 12px;
        background: #0d0a08;
        border-bottom: 1px solid rgba(224, 214, 200, 0.1);
      }

      .bm-stage-chip {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 4px 11px;
        border-radius: 999px;
        background: rgba(24, 19, 15, 0.92);
        border: 1px solid rgba(226, 167, 83, 0.34);
      }

      .bm-stage-time {
        font-size: 0.82rem;
        font-weight: 700;
        color: #f3eadc;
        direction: ltr;
        unicode-bidi: isolate;
        font-variant-numeric: tabular-nums;
      }

      .bm-stage-badge {
        font-size: 0.74rem;
        font-weight: 700;
        color: #e2a753;
        padding-right: 8px;
        border-right: 1px solid rgba(224, 214, 200, 0.2);
      }

      .bm-overlay-actions {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .bm-glass-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 36px;
        padding: 0 12px;
        border-radius: 999px;
        background: #17120e;
        border: 1px solid rgba(224, 214, 200, 0.24);
        color: #e8cea2;
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
        transition: border-color 0.2s ease, background-color 0.2s ease, color 0.2s ease;
      }

      .bm-glass-btn:hover {
        border-color: #e2a753;
        background: #241b14;
        color: #fff3da;
      }

      .bm-glass-btn[aria-pressed="true"] {
        border-color: rgba(226, 167, 83, 0.52);
      }

      .bm-svg {
        display: block;
        width: 100%;
        height: auto;
        font-family: "Assistant", "Heebo", "Segoe UI", Arial, sans-serif;
      }

      .bm-wrap.bm-fit .bm-svg {
        width: auto;
        max-width: 100%;
        max-height: calc(94vh - 205px);
        margin: 0 auto;
      }

      .bm-camera {
        transform-box: view-box;
        transform-origin: 0 0;
        transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bm-buildings rect {
        fill: #1d1712;
        stroke: rgba(224, 214, 200, 0.14);
        stroke-width: 1.1;
      }

      .bm-layer {
        transition: opacity 0.32s ease;
      }

      .bm-dim {
        opacity: 0.24;
      }

      .bm-dim-more {
        opacity: 0.14;
      }

      .bm-hide-zoom {
        opacity: 0;
        pointer-events: none;
      }

      .bm-hotspot {
        cursor: pointer;
      }

      .bm-glare-on {
        opacity: 1;
      }

      .bm-glare-off {
        opacity: 0.06;
      }

      .bm-pulse-brass {
        fill: rgba(226, 167, 83, 0.16);
        stroke: #e2a753;
        stroke-width: 1.6;
        transform-box: fill-box;
        transform-origin: center;
        animation: bmPulseRing 2.1s ease-out infinite;
      }

      .bm-pulse-terracotta {
        fill: rgba(196, 98, 76, 0.2);
        stroke: #d46d56;
        stroke-width: 1.6;
        transform-box: fill-box;
        transform-origin: center;
        animation: bmPulseRing 2.1s ease-out infinite;
      }

      .bm-dash-anim {
        animation: bmDashFlow 1.6s linear infinite;
      }

      .bm-dash-anim-rev {
        animation: bmDashFlow 1.6s linear infinite;
      }

      .bm-draw-path {
        stroke-dasharray: 420;
        stroke-dashoffset: 0;
        animation: bmDrawLine 0.85s cubic-bezier(0.22, 1, 0.36, 1) 1;
      }

      @keyframes bmPulseRing {
        0% {
          transform: scale(0.86);
          opacity: 0.95;
        }
        70% {
          transform: scale(1.24);
          opacity: 0.35;
        }
        100% {
          transform: scale(1.32);
          opacity: 0.12;
        }
      }

      @keyframes bmDashFlow {
        from {
          stroke-dashoffset: 22;
        }
        to {
          stroke-dashoffset: 0;
        }
      }

      @keyframes bmDrawLine {
        from {
          stroke-dashoffset: 420;
        }
        to {
          stroke-dashoffset: 0;
        }
      }

      .bm-label-pill {
        fill: rgba(12, 9, 7, 0.92);
        stroke: rgba(224, 214, 200, 0.24);
        stroke-width: 1;
      }

      .bm-pill-brass {
        stroke: rgba(226, 167, 83, 0.62);
      }

      .bm-text-road {
        fill: #e3d6c4;
        font-size: 16px;
        font-weight: 700;
        letter-spacing: 0.02em;
      }

      .bm-text-anchor {
        fill: #d8cbba;
        font-size: 13.5px;
        font-weight: 600;
      }

      .bm-text-heading {
        fill: #f0d7ac;
        font-size: 14px;
        font-weight: 700;
      }

      .bm-text-main {
        fill: #dfd4c5;
        font-size: 13.5px;
        font-weight: 600;
      }

      .bm-text-brass {
        fill: #f0be74;
        font-size: 13.5px;
        font-weight: 700;
      }

      .bm-text-enemy {
        fill: #e79683;
        font-size: 13.5px;
        font-weight: 700;
      }

      .bm-text-flank {
        fill: #b9cfb9;
        font-size: 13.5px;
        font-weight: 700;
      }

      .bm-text-subtle {
        fill: #a89989;
        font-size: 12.5px;
      }

      .bm-caption {
        padding: 12px 16px;
        border-top: 1px solid rgba(224, 214, 200, 0.1);
        background: #100c0a;
      }

      .bm-caption-top {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 10px;
        margin-bottom: 6px;
      }

      .bm-caption-time {
        font-size: 0.86rem;
        font-weight: 700;
        color: #e2a753;
        direction: ltr;
        unicode-bidi: isolate;
        font-variant-numeric: tabular-nums;
      }

      .bm-caption-title {
        font-family: "Frank Ruhl Libre", Georgia, serif;
        font-size: 1.04rem;
        font-weight: 700;
        color: #e8cea2;
      }

      .bm-caption-text {
        margin: 0 0 12px;
        font-size: 0.93rem;
        line-height: 1.6;
        color: #d2c6b6;
      }

      .bm-legend {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px 18px;
        padding-top: 10px;
        border-top: 1px solid rgba(224, 214, 200, 0.08);
        font-size: 0.8rem;
        color: #b7a796;
      }

      .bm-legend.bm-legend-bare {
        padding-top: 0;
        border-top: none;
      }

      .bm-leg-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .bm-sw {
        display: inline-block;
        width: 10px;
        height: 10px;
        border-radius: 2px;
      }

      .bm-sw-brass {
        background: #e2a753;
      }

      .bm-sw-cone {
        background: linear-gradient(180deg, #f5c97a, rgba(226, 167, 83, 0.25));
      }

      .bm-sw-enemy {
        background: #c4624c;
        border-radius: 50%;
      }

      .bm-sw-flank {
        background: #92ab97;
      }

      @media (max-width: 640px) {
        .bm-overlay-bar {
          padding: 7px 10px;
        }
        .bm-stage-chip {
          padding: 4px 10px;
          gap: 6px;
        }
        .bm-stage-time {
          font-size: 0.76rem;
        }
        .bm-stage-badge {
          font-size: 0.7rem;
          padding-right: 6px;
        }
        .bm-glass-btn {
          min-height: 36px;
          padding: 0 10px;
          font-size: 0.74rem;
        }
        .bm-caption {
          padding: 10px 12px;
        }
        .bm-legend {
          gap: 6px 12px;
          font-size: 0.75rem;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .bm-camera,
        .bm-layer {
          transition: none;
        }
        .bm-pulse-brass,
        .bm-pulse-terracotta,
        .bm-dash-anim,
        .bm-dash-anim-rev,
        .bm-draw-path {
          animation: none;
        }
      }
    `,
  ],
})
export class BattleMapComponent {
  @Input() activeStop!: BattleTimelineStop;
  @Input() stops: BattleTimelineStop[] = [];
  @Input() cameraZoom = true;
  @Input() bare = false;
  @Input() fitViewport = false;
  @Input() showLegend = true;
  @Input() showOverlayControls = true;
  @Output() selectStop = new EventEmitter<string>();
  @Output() cameraZoomChange = new EventEmitter<boolean>();
  @Output() expandMap = new EventEmitter<void>();

  get glareActive(): boolean {
    return (
      this.activeStop.focus === "suweidan-glare" ||
      this.activeStop.focus === "entry-1" ||
      this.activeStop.focus === "weinberg" ||
      this.activeStop.focus === "entries-2-4"
    );
  }

  get isWideView(): boolean {
    return (
      !this.cameraZoom ||
      this.activeStop.focus === "ambush-start" ||
      this.activeStop.focus === "flank-end"
    );
  }

  get stuckJeepLabel(): string {
    return this.isFocused("entry-5")
      ? "כניסה 5 - ניפוץ הפנסים"
      : "ג'יפ סווידאן ונוב (תקוע)";
  }

  get cameraTransform(): string {
    if (!this.cameraZoom || !this.activeStop) {
      return "translate(0px, 0px) scale(1)";
    }
    const preset = CAMERA_PRESETS[this.activeStop.focus] || { x: 380, y: 235, s: 1 };
    const s = preset.s;
    const minTx = 760 - 760 * s;
    const minTy = 470 - 470 * s;
    const tx = Math.min(0, Math.max(minTx, 380 - preset.x * s));
    const ty = Math.min(0, Math.max(minTy, 235 - preset.y * s));
    return `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s})`;
  }

  isFocused(key: MapFocusKey): boolean {
    return this.activeStop.focus === key;
  }

  isAny(keys: MapFocusKey[]): boolean {
    return keys.includes(this.activeStop.focus);
  }

  toggleCameraZoom(): void {
    this.cameraZoomChange.emit(!this.cameraZoom);
  }

  select(id: string): void {
    this.selectStop.emit(id);
  }
}
