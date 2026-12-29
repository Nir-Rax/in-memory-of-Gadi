import { Component, EventEmitter, Input, Output } from "@angular/core";
import { CommonModule } from "@angular/common";

export type DesignId = "original" | "stone-gold" | "candlelight" | "heritage";

export interface DesignOption {
  id: DesignId;
  shortNum: string;
  label: string;
  shortLabel: string;
  subtitle: string;
  swatch: string;
}

@Component({
  selector: "app-design-switcher",
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Discreet hidden edge buttons shown on the untouched original site -->
    <aside
      class="ds-hidden-dock"
      *ngIf="activeDesign === 'original'"
      aria-label="תצוגה מקדימה של עיצובים חדשים"
    >
      <button
        *ngFor="let opt of previewOptions"
        type="button"
        class="ds-stealth-btn"
        (click)="choose(opt.id)"
        [title]="opt.label + ' — ' + opt.subtitle"
        [attr.aria-label]="'עבור אל ' + opt.label"
      >
        <span class="ds-stealth-num">{{ opt.shortNum }}</span>
        <span class="ds-stealth-tip">{{ opt.label }}</span>
      </button>
    </aside>

    <!-- Sleek slim bottom floating pill bar when viewing any of the 3 new designs -->
    <aside
      class="ds-preview-dock"
      *ngIf="activeDesign !== 'original'"
      [class.minimized]="minimized"
      dir="rtl"
      aria-label="בורר עיצובים"
    >
      <button
        *ngIf="minimized"
        type="button"
        class="ds-restore-pill"
        (click)="minimized = false"
        title="פתח בורר עיצובים"
      >
        <span>עיצובים (3)</span>
      </button>

      <div class="ds-pill-bar" *ngIf="!minimized">
        <div class="ds-pill-group">
          <button
            *ngFor="let opt of previewOptions"
            type="button"
            class="ds-pill-choice"
            [class.active]="activeDesign === opt.id"
            (click)="choose(opt.id)"
            [title]="opt.subtitle"
          >
            <span class="ds-swatch" [style.background]="opt.swatch"></span>
            <span>{{ opt.shortNum }} · {{ opt.shortLabel }}</span>
          </button>
        </div>

        <span class="ds-pill-sep" aria-hidden="true"></span>

        <div class="ds-pill-actions">
          <button type="button" class="ds-pill-action ds-pill-back" (click)="choose('original')">
            המקורי
          </button>
          <button
            type="button"
            class="ds-pill-action"
            (click)="copyCurrentLink()"
            [title]="copied ? 'הקישור הועתק!' : 'העתק קישור לעיצוב זה'"
          >
            {{ copied ? "הועתק ✓" : "קישור" }}
          </button>
          <button
            type="button"
            class="ds-pill-min"
            (click)="minimized = true"
            title="מזער סרגל"
            aria-label="מזער סרגל"
          >
            −
          </button>
        </div>
      </div>
    </aside>
  `,
  styles: [
    `
      /* Discreet subtle buttons placed near top-left (below navbar) on the original site */
      .ds-hidden-dock {
        position: fixed;
        left: 12px;
        top: 84px;
        z-index: 2100;
        display: flex;
        flex-direction: row;
        gap: 6px;
        opacity: 0.42;
        transition: opacity 0.25s ease;
      }

      .ds-hidden-dock:hover,
      .ds-hidden-dock:focus-within {
        opacity: 1;
      }

      .ds-stealth-btn {
        position: relative;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 1px solid rgba(51, 51, 51, 0.35);
        background: rgba(255, 255, 255, 0.86);
        color: #222;
        font-family: "Heebo", Arial, sans-serif;
        font-size: 12px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        cursor: pointer;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.14);
        transition: transform 0.2s ease, background-color 0.2s ease, color 0.2s ease;
      }

      .ds-stealth-btn:hover {
        transform: scale(1.1);
        background: #222;
        color: #fff;
        border-color: #222;
      }

      .ds-stealth-tip {
        position: absolute;
        left: 0;
        top: 36px;
        transform: translateY(-4px);
        background: rgba(24, 28, 34, 0.94);
        color: #fff;
        font-size: 12px;
        font-weight: 500;
        white-space: nowrap;
        padding: 4px 10px;
        border-radius: 6px;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.2s ease, transform 0.2s ease;
        direction: rtl;
      }

      .ds-stealth-btn:hover .ds-stealth-tip {
        opacity: 1;
        transform: translateY(0);
      }

      /* Slim centered floating pill bar near top while inspecting a new design */
      .ds-preview-dock {
        position: fixed;
        top: 82px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 2100;
        font-family: "Heebo", Arial, sans-serif;
        max-width: calc(100vw - 20px);
      }

      .ds-preview-dock.minimized {
        left: 14px;
        transform: none;
      }

      .ds-restore-pill {
        background: rgba(18, 22, 29, 0.92);
        color: #f4f5f7;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 999px;
        padding: 8px 16px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.3);
        backdrop-filter: blur(12px);
      }

      .ds-pill-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        background: rgba(16, 20, 27, 0.92);
        color: #f4f5f7;
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 999px;
        padding: 6px 8px;
        box-shadow: 0 14px 38px rgba(0, 0, 0, 0.32);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
      }

      .ds-pill-group {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .ds-pill-choice {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: transparent;
        border: 1px solid transparent;
        border-radius: 999px;
        padding: 6px 12px;
        color: rgba(244, 245, 247, 0.78);
        font-size: 12.5px;
        font-weight: 500;
        white-space: nowrap;
        cursor: pointer;
        transition: all 0.18s ease;
      }

      .ds-pill-choice:hover {
        color: #fff;
        background: rgba(255, 255, 255, 0.08);
      }

      .ds-pill-choice.active {
        background: rgba(226, 167, 83, 0.2);
        border-color: rgba(226, 167, 83, 0.65);
        color: #fff;
        font-weight: 600;
      }

      .ds-swatch {
        width: 12px;
        height: 12px;
        border-radius: 50%;
        flex-shrink: 0;
        border: 1px solid rgba(255, 255, 255, 0.4);
      }

      .ds-pill-sep {
        width: 1px;
        height: 20px;
        background: rgba(255, 255, 255, 0.15);
        flex-shrink: 0;
      }

      .ds-pill-actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .ds-pill-action {
        background: rgba(255, 255, 255, 0.08);
        color: rgba(244, 245, 247, 0.9);
        border: none;
        border-radius: 999px;
        padding: 6px 11px;
        font-size: 12px;
        font-weight: 500;
        white-space: nowrap;
        cursor: pointer;
        transition: background 0.18s ease;
      }

      .ds-pill-action:hover {
        background: rgba(255, 255, 255, 0.18);
        color: #fff;
      }

      .ds-pill-back {
        background: rgba(255, 255, 255, 0.13);
      }

      .ds-pill-min {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: none;
        background: rgba(255, 255, 255, 0.08);
        color: rgba(244, 245, 247, 0.85);
        font-size: 15px;
        line-height: 1;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .ds-pill-min:hover {
        background: rgba(255, 255, 255, 0.2);
      }

      @media (max-width: 720px) {
        .ds-hidden-dock {
          opacity: 0.55;
          left: 8px;
          top: 78px;
        }
        .ds-preview-dock {
          top: 76px;
        }
        .ds-pill-bar {
          flex-wrap: wrap;
          justify-content: center;
          border-radius: 16px;
          padding: 8px;
          gap: 6px;
        }
        .ds-pill-sep {
          display: none;
        }
        .ds-pill-choice {
          padding: 5px 10px;
          font-size: 12px;
        }
      }
    `,
  ],
})
export class DesignSwitcherComponent {
  @Input() activeDesign: DesignId = "original";
  @Output() selectDesign = new EventEmitter<DesignId>();

  minimized = false;
  copied = false;

  readonly previewOptions: DesignOption[] = [
    {
      id: "stone-gold",
      shortNum: "1",
      label: "עיצוב 1 · אבן ואור",
      shortLabel: "אבן ואור",
      subtitle: "אבן ירושלמית חמה וזהב",
      swatch: "linear-gradient(135deg, #f6f2ea 50%, #9c7b49 50%)",
    },
    {
      id: "candlelight",
      shortNum: "2",
      label: "עיצוב 2 · נר בלילה",
      shortLabel: "נר בלילה",
      subtitle: "כהה, מרגש ואור נרות",
      swatch: "linear-gradient(135deg, #0c1017 50%, #e2a753 50%)",
    },
    {
      id: "heritage",
      shortNum: "3",
      label: "עיצוב 3 · מורשת וגבורה",
      shortLabel: "מורשת וגבורה",
      subtitle: "עיתונאי נקי בגווני מג״ב",
      swatch: "linear-gradient(135deg, #ffffff 50%, #354f42 50%)",
    },
  ];

  choose(id: DesignId): void {
    this.minimized = false;
    this.selectDesign.emit(id);
  }

  copyCurrentLink(): void {
    const url = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        this.copied = true;
        setTimeout(() => (this.copied = false), 2000);
      });
    }
  }
}
