import { Component, EventEmitter, Input, Output } from "@angular/core";
import { CommonModule } from "@angular/common";
import { BattleTimelineStop, MapFocusKey } from "./battle-data";

@Component({
  selector: "app-battle-map",
  standalone: true,
  imports: [CommonModule],
  template: `
    <figure class="bm-wrap" aria-label="מפה סכמטית אינטראקטיבית של קרב ציר המתפללים">
      <div class="bm-head">
        <span class="bm-head-label">מפה סכמטית</span>
        <span class="bm-head-meta">לחיצה על סימן או על תחנה בציר הזמן מדגישה את האזור</span>
      </div>

      <div class="bm-svg-box">
        <svg
          class="bm-svg"
          viewBox="0 0 760 470"
          role="img"
          aria-label="מפת קרב ציר המתפללים, השער הדרומי, סמטת הגבורה, ג'יפ סווידאן ומסלול ג'יפ 751"
        >
          <defs>
            <pattern id="bm-grid" width="38" height="38" patternUnits="userSpaceOnUse">
              <path d="M 38 0 L 0 0 0 38" fill="none" stroke="rgba(224,214,200,0.035)" stroke-width="1" />
            </pattern>
            <linearGradient id="bm-glare-cone" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stop-color="#f5c97a" stop-opacity="0.58" />
              <stop offset="48%" stop-color="#e2a753" stop-opacity="0.24" />
              <stop offset="100%" stop-color="#e2a753" stop-opacity="0.02" />
            </linearGradient>
            <marker id="bm-arrow-brass" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#e2a753" />
            </marker>
            <marker id="bm-arrow-muted" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#b7a796" />
            </marker>
            <marker id="bm-arrow-flank" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#8ea392" />
            </marker>
          </defs>

          <!-- Paper/stone dark architectural backdrop -->
          <rect x="0" y="0" width="760" height="470" fill="#130f0c" />
          <rect x="0" y="0" width="760" height="470" fill="url(#bm-grid)" />

          <!-- Subtle compass rose (North up) -->
          <g transform="translate(40,42)" aria-hidden="true">
            <circle cx="0" cy="0" r="14" fill="none" stroke="rgba(224,214,200,0.2)" stroke-width="1" />
            <path d="M 0 -10 L 3 2 L 0 -1 L -3 2 Z" fill="#e2a753" />
            <text x="0" y="25" text-anchor="middle" fill="#a69888" font-size="11" font-family="Assistant, Heebo, sans-serif">צפון</text>
          </g>

          <!-- Surrounding stone compound footprints (Abu Sneina / Jabel Juhar) -->
          <g class="bm-buildings">
            <rect x="196" y="176" width="134" height="92" rx="2" />
            <rect x="196" y="286" width="134" height="96" rx="2" />
            <rect x="424" y="176" width="136" height="92" rx="2" />
            <rect x="424" y="286" width="136" height="96" rx="2" />
            <rect x="196" y="34" width="128" height="58" rx="2" stroke-dasharray="4 4" opacity="0.55" />
            <rect x="430" y="34" width="142" height="58" rx="2" stroke-dasharray="4 4" opacity="0.55" />
          </g>

          <!-- Neighborhood labels -->
          <text x="646" y="268" text-anchor="middle" class="bm-text-subtle">אבו סנינה</text>
          <text x="646" y="287" text-anchor="middle" class="bm-text-subtle">ג'אבל ג'ואר</text>

          <!-- Worshippers' Route (Main road) -->
          <rect x="78" y="110" width="644" height="50" fill="#1e1813" stroke="rgba(224,214,200,0.22)" stroke-width="1.2" />
          <line x1="88" y1="135" x2="714" y2="135" stroke="rgba(224,214,200,0.14)" stroke-width="1" stroke-dasharray="8 8" />

          <!-- Direction to Cave of the Patriarchs -->
          <g [class.bm-dim]="!isAny(['ambush-start', 'entries-2-4'])" class="bm-layer">
            <line x1="696" y1="135" x2="640" y2="135" stroke="#b7a796" stroke-width="1.4" marker-end="url(#bm-arrow-muted)" />
          </g>
          <text x="648" y="96" text-anchor="middle" class="bm-text-main">כיוון מערת המכפלה</text>
          <text x="515" y="140" text-anchor="middle" class="bm-text-road">ציר המתפללים</text>

          <!-- Alley ("Simtat HaGvura") ~30m deep -->
          <rect x="342" y="159" width="70" height="229" fill="#1a1511" stroke="rgba(224,214,200,0.24)" stroke-width="1.2" />
          <line x1="342" y1="160" x2="412" y2="160" stroke="#1a1511" stroke-width="2" />
          <!-- Thick stone walls lining alley mouth -->
          <line x1="342" y1="160" x2="342" y2="388" stroke="#6f6255" stroke-width="2" />
          <line x1="412" y1="160" x2="412" y2="388" stroke="#6f6255" stroke-width="2" />
          <text x="377" y="414" text-anchor="middle" class="bm-text-heading">"סמטת הגבורה"</text>
          <text x="377" y="432" text-anchor="middle" class="bm-text-subtle">עומק כ-30 מ'</text>

          <!-- South Gate ("HaPishpesh") - Kiryat Arba -->
          <g class="bm-layer" [class.bm-active]="isFocused('ambush-start') || isFocused('entry-5') || isFocused('flank-end')">
            <rect x="66" y="72" width="12" height="44" fill="#4f453b" stroke="#9b8d7e" stroke-width="1" />
            <rect x="66" y="154" width="12" height="44" fill="#4f453b" stroke="#9b8d7e" stroke-width="1" />
            <line x1="72" y1="116" x2="72" y2="154" stroke="#e2a753" stroke-width="2" stroke-dasharray="4 3" />
            <text x="122" y="46" text-anchor="middle" class="bm-text-subtle">קריית ארבע</text>
            <text x="122" y="64" text-anchor="middle" class="bm-text-heading">השער הדרומי ("הפשפש")</text>
          </g>

          <!-- Glare cone from Suweidan's stuck jeep (dims out on Entry 5 when shattered) -->
          <g class="bm-layer" [class.bm-glare-on]="glareActive" [class.bm-glare-off]="!glareActive">
            <polygon points="363,294 391,294 426,158 328,158" fill="url(#bm-glare-cone)" />
          </g>

          <!-- Enemy Ambush Points (Terracotta muted) -->
          <g
            class="bm-layer bm-hotspot"
            [class.bm-dim]="!isAny(['ambush-start', 'entry-1', 'entry-5', 'liebman-recon', 'flank-end'])"
            (click)="select('ambush-start')"
          >
            <!-- Terrorist 1 near South Gate -->
            <circle *ngIf="isFocused('ambush-start') || isFocused('flank-end')" cx="116" cy="186" r="14" class="bm-pulse-terracotta" />
            <circle cx="116" cy="186" r="6" fill="#c4624c" stroke="#130f0c" stroke-width="1.5" />
            <rect x="74" y="200" width="84" height="22" rx="4" class="bm-label-pill" />
            <text x="116" y="215" text-anchor="middle" class="bm-text-enemy">מוקד מחבל 1</text>

            <!-- Ambush 2 East side of alley -->
            <circle *ngIf="isAny(['ambush-start', 'liebman-recon', 'flank-end'])" cx="426" cy="248" r="14" class="bm-pulse-terracotta" />
            <circle cx="426" cy="248" r="6" fill="#c4624c" stroke="#130f0c" stroke-width="1.5" />
            <rect x="438" y="236" width="112" height="22" rx="4" class="bm-label-pill" />
            <text x="494" y="251" text-anchor="middle" class="bm-text-enemy">מוקד מארב מזרחי</text>

            <!-- Ambush 3 West side of alley -->
            <circle *ngIf="isAny(['ambush-start', 'liebman-recon', 'flank-end'])" cx="328" cy="332" r="14" class="bm-pulse-terracotta" />
            <circle cx="328" cy="332" r="6" fill="#c4624c" stroke="#130f0c" stroke-width="1.5" />
            <rect x="206" y="320" width="110" height="22" rx="4" class="bm-label-pill" />
            <text x="261" y="335" text-anchor="middle" class="bm-text-enemy">מוקד מארב מערבי</text>
          </g>

          <!-- Buanish position near gate -->
          <g
            class="bm-layer bm-hotspot"
            [class.bm-dim]="!isAny(['ambush-start', 'entry-5'])"
            (click)="select('entry-5')"
          >
            <rect x="130" y="114" width="12" height="12" transform="rotate(45 136 120)" fill="#e2a753" stroke="#130f0c" stroke-width="1.5" />
            <rect x="128" y="82" width="106" height="21" rx="4" class="bm-label-pill" />
            <text x="181" y="96" text-anchor="middle" class="bm-text-brass">עמדת יצחק בואניש</text>
          </g>

          <!-- Southern flank route (~23:00) -->
          <g class="bm-layer" [class.bm-dim]="!isFocused('flank-end')">
            <path
              d="M 622 418 Q 520 436 462 390 L 428 342"
              fill="none"
              stroke="#8ea392"
              stroke-width="2.2"
              stroke-dasharray="6 5"
              marker-end="url(#bm-arrow-flank)"
            />
            <rect *ngIf="isFocused('flank-end')" x="526" y="408" width="166" height="22" rx="4" class="bm-label-pill" />
            <text *ngIf="isFocused('flank-end')" x="609" y="423" text-anchor="middle" class="bm-text-flank">איגוף מדרום - גדוד 931</text>
          </g>

          <!-- Armored Defender Recon (~19:45) -->
          <g class="bm-layer" [class.bm-dim]="!isFocused('liebman-recon')">
            <path
              d="M 480 135 L 388 135 Q 377 135 377 152 L 377 224"
              fill="none"
              stroke="#b7a796"
              stroke-width="2.2"
              stroke-dasharray="4 4"
              marker-end="url(#bm-arrow-muted)"
            />
            <rect *ngIf="isFocused('liebman-recon')" x="442" y="168" width="132" height="22" rx="4" class="bm-label-pill" />
            <text *ngIf="isFocused('liebman-recon')" x="508" y="183" text-anchor="middle" class="bm-text-main">דיפנדר ממוגן (ליבמן)</text>
          </g>

          <!-- APC entry (19:50-21:30) -->
          <g class="bm-layer" [class.bm-dim]="!isFocused('apc-evac')">
            <rect x="364" y="170" width="26" height="36" rx="4" fill="#3a332b" stroke="#e2a753" stroke-width="1.6" />
            <rect *ngIf="isFocused('apc-evac')" x="434" y="192" width="128" height="22" rx="4" class="bm-label-pill" />
            <text *ngIf="isFocused('apc-evac')" x="498" y="207" text-anchor="middle" class="bm-text-brass">נגמ"שים ופינוי (20:15)</text>
          </g>

          <!-- Jeep 751 Reverse Rescue Route (Entries 2-4) -->
          <g
            class="bm-layer bm-hotspot"
            [class.bm-dim]="!isAny(['entries-2-4'])"
            (click)="select('entries-2-4')"
          >
            <path
              d="M 556 144 L 402 144 Q 391 144 391 158 L 391 278"
              fill="none"
              stroke="#e2a753"
              stroke-width="2.2"
              stroke-dasharray="6 4"
              marker-end="url(#bm-arrow-brass)"
            />
            <path
              d="M 363 278 L 363 158 Q 363 144 352 144 L 250 144"
              fill="none"
              stroke="#e2a753"
              stroke-width="1.8"
              stroke-dasharray="3 4"
              marker-end="url(#bm-arrow-brass)"
            />
            <rect x="444" y="192" width="150" height="22" rx="4" class="bm-label-pill" *ngIf="isFocused('entries-2-4')" />
            <text x="519" y="207" text-anchor="middle" class="bm-text-brass" *ngIf="isFocused('entries-2-4')">כניסות 2-4 (לאחור)</text>
          </g>

          <!-- Jeep 751 Entry 1 marker (~20m) -->
          <g
            class="bm-layer bm-hotspot"
            [class.bm-dim]="!isAny(['entry-1', 'entries-2-4'])"
            (click)="select('entry-1')"
          >
            <circle *ngIf="isFocused('entry-1')" cx="377" cy="264" r="16" class="bm-pulse-brass" />
            <circle cx="377" cy="264" r="7" fill="#e2a753" stroke="#130f0c" stroke-width="1.6" />
            <line x1="369" y1="264" x2="322" y2="254" stroke="#e2a753" stroke-width="1" stroke-dasharray="2 2" *ngIf="isFocused('entry-1') || isFocused('entries-2-4')" />
            <rect x="206" y="238" width="114" height="22" rx="4" class="bm-label-pill" />
            <text x="263" y="253" text-anchor="middle" class="bm-text-brass">ג'יפ 751 - כניסה 1</text>
          </g>

          <!-- Col. Dror Weinberg marker -->
          <g
            class="bm-layer bm-hotspot"
            [class.bm-dim]="!isFocused('weinberg')"
            (click)="select('weinberg')"
          >
            <circle *ngIf="isFocused('weinberg')" cx="366" cy="218" r="15" class="bm-pulse-brass" />
            <circle cx="366" cy="218" r="6" fill="#e8cea2" stroke="#130f0c" stroke-width="1.6" />
            <line x1="358" y1="216" x2="322" y2="206" stroke="#e8cea2" stroke-width="1" stroke-dasharray="2 2" />
            <rect x="204" y="192" width="118" height="22" rx="4" class="bm-label-pill" />
            <text x="263" y="207" text-anchor="middle" class="bm-text-heading">אל"ם דרור וינברג</text>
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
              stroke-width="2.6"
              marker-end="url(#bm-arrow-brass)"
            />
          </g>

          <!-- Suweidan & Nov's Stuck Jeep -->
          <g
            class="bm-layer bm-hotspot"
            [class.bm-dim]="!isAny(['suweidan-glare', 'entry-5', 'entry-1', 'entries-2-4'])"
            (click)="select('suweidan-glare')"
          >
            <circle *ngIf="isFocused('suweidan-glare')" cx="377" cy="316" r="26" class="bm-pulse-brass" />
            <g transform="translate(377, 316) rotate(-14)">
              <rect x="-13" y="-21" width="26" height="42" rx="4" fill="#2d241c" stroke="#e8cea2" stroke-width="1.6" />
              <rect x="-9" y="-12" width="18" height="10" rx="2" fill="#18120e" />
              <!-- Headlights -->
              <circle cx="-8" cy="-21" r="2.8" [attr.fill]="isFocused('entry-5') ? '#7d6c5a' : '#fff3c4'" />
              <circle cx="8" cy="-21" r="2.8" [attr.fill]="isFocused('entry-5') ? '#7d6c5a' : '#fff3c4'" />
            </g>
            <!-- Shattered headlights mark on Entry 5 -->
            <g *ngIf="isFocused('entry-5')" transform="translate(377, 293)">
              <circle cx="0" cy="0" r="14" class="bm-pulse-brass" />
              <path d="M -8 -6 L 8 6 M 8 -6 L -8 6 M 0 -9 L 0 9" stroke="#f5c97a" stroke-width="1.8" />
            </g>
            <line x1="394" y1="336" x2="432" y2="352" stroke="#e8cea2" stroke-width="1" stroke-dasharray="2 2" />
            <rect x="434" y="340" width="156" height="24" rx="4" class="bm-label-pill" />
            <text x="512" y="356" text-anchor="middle" class="bm-text-heading">{{ stuckJeepLabel }}</text>
          </g>
        </svg>
      </div>

      <figcaption class="bm-caption">
        <div class="bm-caption-top">
          <span class="bm-caption-time">{{ activeStop.time }}</span>
          <span class="bm-caption-title">{{ activeStop.title }}</span>
        </div>
        <p class="bm-caption-text">{{ activeStop.mapCaption }}</p>
        <div class="bm-legend" aria-label="מקרא">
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
        border-radius: 6px;
        overflow: hidden;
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
        width: 100%;
        background: #130f0c;
      }

      .bm-svg {
        display: block;
        width: 100%;
        height: auto;
        font-family: "Assistant", "Heebo", "Segoe UI", Arial, sans-serif;
      }

      .bm-buildings rect {
        fill: #1b1612;
        stroke: rgba(224, 214, 200, 0.12);
        stroke-width: 1;
      }

      .bm-layer {
        transition: opacity 0.28s ease;
      }

      .bm-dim {
        opacity: 0.28;
      }

      .bm-hotspot {
        cursor: pointer;
      }

      .bm-glare-on {
        opacity: 1;
      }

      .bm-glare-off {
        opacity: 0.08;
      }

      .bm-pulse-brass {
        fill: rgba(226, 167, 83, 0.14);
        stroke: #e2a753;
        stroke-width: 1.4;
      }

      .bm-pulse-terracotta {
        fill: rgba(196, 98, 76, 0.18);
        stroke: #c4624c;
        stroke-width: 1.4;
      }

      .bm-label-pill {
        fill: rgba(15, 12, 9, 0.88);
        stroke: rgba(224, 214, 200, 0.16);
        stroke-width: 0.8;
      }

      .bm-text-road {
        fill: #d6c8b6;
        font-size: 15px;
        font-weight: 700;
        letter-spacing: 0.02em;
      }

      .bm-text-heading {
        fill: #e8cea2;
        font-size: 13px;
        font-weight: 600;
      }

      .bm-text-main {
        fill: #d2c6b6;
        font-size: 12.5px;
        font-weight: 500;
      }

      .bm-text-brass {
        fill: #e2a753;
        font-size: 12px;
        font-weight: 600;
      }

      .bm-text-enemy {
        fill: #d9826d;
        font-size: 12px;
        font-weight: 600;
      }

      .bm-text-flank {
        fill: #adc2b1;
        font-size: 12px;
        font-weight: 600;
      }

      .bm-text-subtle {
        fill: #988b7d;
        font-size: 12px;
      }

      .bm-caption {
        padding: 14px 16px;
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
        gap: 10px 16px;
        padding-top: 10px;
        border-top: 1px solid rgba(224, 214, 200, 0.08);
        font-size: 0.8rem;
        color: #a69888;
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
        background: #8ea392;
      }

      @media (max-width: 768px) {
        .bm-head {
          flex-direction: column;
          gap: 2px;
          padding: 10px 12px;
        }
        .bm-caption {
          padding: 12px;
        }
      }
    `,
  ],
})
export class BattleMapComponent {
  @Input() activeStop!: BattleTimelineStop;
  @Input() stops: BattleTimelineStop[] = [];
  @Output() selectStop = new EventEmitter<string>();

  get glareActive(): boolean {
    return (
      this.activeStop.focus === "suweidan-glare" ||
      this.activeStop.focus === "entry-1" ||
      this.activeStop.focus === "weinberg" ||
      this.activeStop.focus === "entries-2-4"
    );
  }

  get stuckJeepLabel(): string {
    return this.isFocused("entry-5")
      ? "כניסה 5 - ניפוץ הפנסים"
      : "ג'יפ סווידאן ונוב (תקוע)";
  }

  isFocused(key: MapFocusKey): boolean {
    return this.activeStop.focus === key;
  }

  isAny(keys: MapFocusKey[]): boolean {
    return keys.includes(this.activeStop.focus);
  }

  select(id: string): void {
    this.selectStop.emit(id);
  }
}
