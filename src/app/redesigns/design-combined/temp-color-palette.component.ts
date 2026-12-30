import { Component, EventEmitter, Input, OnDestroy, Output } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";

export interface CombinedPalette {
  bg: string;
  bgDeep: string;
  surface: string;
  parchmentCenter: string;
  parchmentMid: string;
  parchmentEdge: string;
  parchmentText: string;
  heading: string;
  text: string;
  muted: string;
  accent: string;
  glow: string;
}

export const DEFAULT_COMBINED_PALETTE: CombinedPalette = {
  bg: "#0E0B09",
  bgDeep: "#0A0806",
  surface: "#18120E",
  parchmentCenter: "#2F2218",
  parchmentMid: "#1E1610",
  parchmentEdge: "#0C0907",
  parchmentText: "#E0D6C8",
  heading: "#E8CEA2",
  text: "#E0D6C8",
  muted: "#A69888",
  accent: "#E2A753",
  glow: "#BE864E",
};

interface PalettePreset {
  id: string;
  label: string;
  swatch: string;
  palette: CombinedPalette;
}

interface PaletteField {
  key: keyof CombinedPalette;
  label: string;
}

interface PaletteGroup {
  title: string;
  fields: PaletteField[];
}

@Component({
  selector: "app-temp-color-palette",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="tcp-root" dir="rtl" aria-label="פלטת צבעים זמנית">
      <!-- Collapsed floating trigger button -->
      <button
        *ngIf="!isOpen"
        type="button"
        class="tcp-toggle"
        (click)="isOpen = true"
        aria-expanded="false"
        aria-label="פתח פלטת צבעים זמנית"
      >
        <i class="fas fa-palette" aria-hidden="true"></i>
        <span>פלטת צבעים (זמני)</span>
      </button>

      <!-- Open drawer -->
      <aside
        *ngIf="isOpen"
        class="tcp-drawer"
        role="dialog"
        aria-label="התאמת פלטת צבעים"
      >
        <header class="tcp-header">
          <div class="tcp-title-wrap">
            <i class="fas fa-palette tcp-title-icon" aria-hidden="true"></i>
            <div>
              <h3>פלטת צבעים (זמני)</h3>
              <p>התאם צבעים בזמן אמת והעתק לשליחה</p>
            </div>
          </div>
          <button
            type="button"
            class="tcp-close"
            (click)="isOpen = false"
            aria-label="סגור פלטת צבעים"
          >
            ×
          </button>
        </header>

        <div class="tcp-body">
          <!-- Quick Presets -->
          <section class="tcp-group">
            <h4 class="tcp-group-title">ערכות מוכנות</h4>
            <div class="tcp-presets">
              <button
                *ngFor="let preset of presets"
                type="button"
                class="tcp-preset-btn"
                [class.active]="isPresetActive(preset)"
                (click)="applyPreset(preset)"
              >
                <span class="tcp-preset-swatch" [style.background]="preset.swatch"></span>
                <span>{{ preset.label }}</span>
              </button>
            </div>
          </section>

          <!-- Grouped Color Pickers -->
          <section class="tcp-group" *ngFor="let group of groups">
            <h4 class="tcp-group-title">{{ group.title }}</h4>
            <div class="tcp-fields">
              <div class="tcp-field" *ngFor="let field of group.fields">
                <label class="tcp-label" [attr.for]="'tcp-hex-' + field.key">{{ field.label }}</label>
                <div class="tcp-controls">
                  <input
                    type="text"
                    class="tcp-hex"
                    dir="ltr"
                    maxlength="7"
                    [id]="'tcp-hex-' + field.key"
                    [value]="palette[field.key]"
                    (change)="onHexInput(field.key, $event)"
                    spellcheck="false"
                    autocomplete="off"
                  />
                  <label class="tcp-color-wrap" [attr.title]="field.label">
                    <input
                      type="color"
                      class="tcp-color"
                      [value]="palette[field.key]"
                      (input)="onColorPick(field.key, $event)"
                      [attr.aria-label]="field.label"
                    />
                  </label>
                </div>
              </div>
            </div>
          </section>
        </div>

        <footer class="tcp-footer">
          <button
            type="button"
            class="tcp-copy-btn"
            [class.copied]="copied"
            (click)="copyPaletteValues()"
          >
            <i [class]="copied ? 'fas fa-check' : 'fas fa-copy'" aria-hidden="true"></i>
            <span>{{ copied ? "הועתק! אפשר להדביק בצ׳אט ✓" : "העתק ערכים לשליחה" }}</span>
          </button>
          <button
            type="button"
            class="tcp-reset-btn"
            (click)="onReset()"
          >
            איפוס
          </button>
        </footer>
      </aside>
    </div>
  `,
  styles: [
    `
      .tcp-root {
        font-family: "Segoe UI", "Arial Hebrew", Arial, sans-serif;
        color: #f3efe8;
      }

      .tcp-toggle {
        position: fixed;
        bottom: 20px;
        left: 20px;
        z-index: 2050;
        display: inline-flex;
        align-items: center;
        gap: 9px;
        background: #151418;
        color: #f3efe8;
        border: 1px solid rgba(226, 167, 83, 0.55);
        border-radius: 999px;
        padding: 10px 18px;
        font-size: 0.92rem;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        transition: transform 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;
      }

      .tcp-toggle i {
        color: #e2a753;
        font-size: 1rem;
      }

      .tcp-toggle:hover {
        transform: translateY(-2px);
        border-color: #e2a753;
        background: #1d1b22;
      }

      .tcp-drawer {
        position: fixed;
        bottom: 20px;
        left: 20px;
        width: 340px;
        max-width: calc(100vw - 24px);
        max-height: calc(100vh - 105px);
        z-index: 2060;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        background: #151418;
        color: #f3efe8;
        border: 1px solid rgba(243, 239, 232, 0.16);
        border-radius: 16px;
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.68);
      }

      .tcp-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 13px 16px;
        background: #1c1a20;
        border-bottom: 1px solid rgba(243, 239, 232, 0.12);
        flex-shrink: 0;
      }

      .tcp-title-wrap {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .tcp-title-icon {
        color: #e2a753;
        font-size: 1.05rem;
      }

      .tcp-header h3 {
        margin: 0;
        font-size: 0.96rem;
        font-weight: 700;
        color: #f3efe8;
        line-height: 1.25;
      }

      .tcp-header p {
        margin: 2px 0 0;
        font-size: 0.74rem;
        color: #b2aba0;
      }

      .tcp-close {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 1px solid rgba(243, 239, 232, 0.16);
        background: transparent;
        color: #f3efe8;
        font-size: 1.25rem;
        line-height: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;
        flex-shrink: 0;
        transition: background-color 0.18s ease, border-color 0.18s ease;
      }

      .tcp-close:hover {
        background: rgba(243, 239, 232, 0.12);
        border-color: rgba(226, 167, 83, 0.6);
      }

      .tcp-body {
        padding: 12px 14px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 14px;
        flex: 1 1 auto;
        min-height: 0;
      }

      .tcp-group {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .tcp-group-title {
        margin: 0;
        font-size: 0.76rem;
        font-weight: 700;
        color: #e2a753;
        letter-spacing: 0.03em;
        padding-bottom: 4px;
        border-bottom: 1px solid rgba(243, 239, 232, 0.08);
      }

      .tcp-presets {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 7px;
      }

      .tcp-preset-btn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 7px 10px;
        border-radius: 9px;
        border: 1px solid rgba(243, 239, 232, 0.14);
        background: #1f1d24;
        color: #f3efe8;
        font-size: 0.8rem;
        font-weight: 600;
        cursor: pointer;
        transition: border-color 0.18s ease, background-color 0.18s ease;
      }

      .tcp-preset-btn:hover {
        border-color: rgba(226, 167, 83, 0.65);
        background: #27242d;
      }

      .tcp-preset-btn.active {
        border-color: #e2a753;
        background: rgba(226, 167, 83, 0.16);
      }

      .tcp-preset-swatch {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.35);
        flex-shrink: 0;
      }

      .tcp-fields {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }

      .tcp-field {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .tcp-label {
        font-size: 0.82rem;
        color: #dfd9cf;
        cursor: pointer;
      }

      .tcp-controls {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }

      .tcp-hex {
        width: 78px;
        padding: 4px 6px;
        border-radius: 6px;
        border: 1px solid rgba(243, 239, 232, 0.18);
        background: #0d0c0f;
        color: #f3efe8;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.78rem;
        text-align: center;
        text-transform: uppercase;
      }

      .tcp-hex:focus {
        outline: none;
        border-color: #e2a753;
      }

      .tcp-color-wrap {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        border-radius: 6px;
        overflow: hidden;
        border: 1px solid rgba(243, 239, 232, 0.25);
        cursor: pointer;
        flex-shrink: 0;
      }

      .tcp-color {
        width: 38px;
        height: 38px;
        padding: 0;
        border: none;
        background: transparent;
        cursor: pointer;
      }

      .tcp-footer {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 14px;
        background: #1c1a20;
        border-top: 1px solid rgba(243, 239, 232, 0.12);
        flex-shrink: 0;
      }

      .tcp-copy-btn {
        flex: 1 1 auto;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        padding: 9px 12px;
        border-radius: 9px;
        border: 1px solid #e2a753;
        background: #e2a753;
        color: #151418;
        font-size: 0.84rem;
        font-weight: 700;
        cursor: pointer;
        transition: background-color 0.18s ease, border-color 0.18s ease;
      }

      .tcp-copy-btn:hover {
        background: #efc075;
        border-color: #efc075;
      }

      .tcp-copy-btn.copied {
        background: #4ca36d;
        border-color: #4ca36d;
        color: #ffffff;
      }

      .tcp-reset-btn {
        padding: 9px 13px;
        border-radius: 9px;
        border: 1px solid rgba(243, 239, 232, 0.22);
        background: transparent;
        color: #f3efe8;
        font-size: 0.82rem;
        font-weight: 600;
        cursor: pointer;
        transition: border-color 0.18s ease, color 0.18s ease;
      }

      .tcp-reset-btn:hover {
        border-color: #e2a753;
        color: #e2a753;
      }

      @media (max-width: 640px) {
        .tcp-toggle {
          left: 12px;
          bottom: 12px;
          padding: 9px 14px;
          font-size: 0.84rem;
        }
        .tcp-drawer {
          left: 12px;
          right: 12px;
          bottom: 12px;
          width: auto;
          max-width: none;
          max-height: 70vh;
        }
      }
    `,
  ],
})
export class TempColorPaletteComponent implements OnDestroy {
  @Input() palette: CombinedPalette = { ...DEFAULT_COMBINED_PALETTE };
  @Output() paletteChange = new EventEmitter<CombinedPalette>();
  @Output() resetPalette = new EventEmitter<void>();

  isOpen = false;
  copied = false;
  private copyTimer?: ReturnType<typeof setTimeout>;

  readonly presets: PalettePreset[] = [
    {
      id: "espresso-deep",
      label: "אספרסו עמוק",
      swatch: "linear-gradient(135deg, #2F2218 50%, #E8CEA2 50%)",
      palette: { ...DEFAULT_COMBINED_PALETTE },
    },
    {
      id: "espresso-warm",
      label: "אספרסו חם",
      swatch: "linear-gradient(135deg, #3C2B1E 50%, #F2D5A5 50%)",
      palette: {
        bg: "#120E0B",
        bgDeep: "#0C0907",
        surface: "#1E1610",
        parchmentCenter: "#3C2B1E",
        parchmentMid: "#251A12",
        parchmentEdge: "#100B08",
        parchmentText: "#E8DDD0",
        heading: "#F2D5A5",
        text: "#E8DDD0",
        muted: "#B5A28E",
        accent: "#E6AD58",
        glow: "#D6924A",
      },
    },
    {
      id: "dark-charcoal",
      label: "פחם כהה",
      swatch: "linear-gradient(135deg, #2A241E 50%, #DFAA59 50%)",
      palette: {
        bg: "#0D0C0F",
        bgDeep: "#09080B",
        surface: "#17161B",
        parchmentCenter: "#2A241E",
        parchmentMid: "#1C1814",
        parchmentEdge: "#0E0C0B",
        parchmentText: "#E5DFD5",
        heading: "#E6CCA0",
        text: "#E5DFD5",
        muted: "#A4A0A8",
        accent: "#DFAA59",
        glow: "#B88C55",
      },
    },
    {
      id: "midnight-blue",
      label: "כחול לילה",
      swatch: "linear-gradient(135deg, #232B3A 50%, #E2A753 50%)",
      palette: {
        bg: "#0C1017",
        bgDeep: "#090C11",
        surface: "#141A24",
        parchmentCenter: "#232B3A",
        parchmentMid: "#171D28",
        parchmentEdge: "#0B0F16",
        parchmentText: "#EAE4DA",
        heading: "#F4E5C8",
        text: "#F1ECE3",
        muted: "#A9B1BE",
        accent: "#E2A753",
        glow: "#D89E4C",
      },
    },
  ];

  readonly groups: PaletteGroup[] = [
    {
      title: "רקעים ומשטחים",
      fields: [
        { key: "bg", label: "רקע ראשי" },
        { key: "bgDeep", label: "רקע אזורים עמוקים" },
        { key: "surface", label: "כרטיסים ומשטחים" },
      ],
    },
    {
      title: "קלף מואר באור נר",
      fields: [
        { key: "parchmentCenter", label: "מרכז הקלף המואר" },
        { key: "parchmentMid", label: "גוף הקלף" },
        { key: "parchmentEdge", label: "שולי הקלף" },
        { key: "parchmentText", label: "טקסט על הקלף" },
      ],
    },
    {
      title: "טקסטים והדגשות",
      fields: [
        { key: "heading", label: "כותרות" },
        { key: "text", label: "טקסט ראשי" },
        { key: "muted", label: "טקסט משני" },
        { key: "accent", label: "הדגשה וכפתורים" },
        { key: "glow", label: "הילת הנר" },
      ],
    },
  ];

  ngOnDestroy(): void {
    if (this.copyTimer) {
      clearTimeout(this.copyTimer);
    }
  }

  isPresetActive(preset: PalettePreset): boolean {
    return (Object.keys(preset.palette) as (keyof CombinedPalette)[]).every(
      (k) => this.palette[k]?.toUpperCase() === preset.palette[k].toUpperCase()
    );
  }

  applyPreset(preset: PalettePreset): void {
    this.paletteChange.emit({ ...preset.palette });
  }

  onColorPick(key: keyof CombinedPalette, event: Event): void {
    const target = event.target as HTMLInputElement;
    const normalized = this.normalizeHex(target.value);
    if (normalized) {
      this.paletteChange.emit({ ...this.palette, [key]: normalized });
    }
  }

  onHexInput(key: keyof CombinedPalette, event: Event): void {
    const target = event.target as HTMLInputElement;
    const normalized = this.normalizeHex(target.value);
    if (normalized) {
      target.value = normalized;
      this.paletteChange.emit({ ...this.palette, [key]: normalized });
    } else {
      target.value = this.palette[key];
    }
  }

  onReset(): void {
    this.resetPalette.emit();
  }

  async copyPaletteValues(): Promise<void> {
    const lines: string[] = ["פלטת צבעים שנבחרה לגרסה המשולבת:"];
    for (const group of this.groups) {
      lines.push(`\n[${group.title}]`);
      for (const field of group.fields) {
        lines.push(`${field.label} (${field.key}): ${this.palette[field.key].toUpperCase()}`);
      }
    }
    const text = lines.join("\n");

    let ok = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {
        ok = false;
      }
    }

    if (!ok) {
      ok = this.fallbackCopy(text);
    }

    if (ok) {
      this.copied = true;
      if (this.copyTimer) {
        clearTimeout(this.copyTimer);
      }
      this.copyTimer = setTimeout(() => {
        this.copied = false;
      }, 2500);
    }
  }

  private normalizeHex(raw: string): string | null {
    const trimmed = raw.trim();
    const withHash = /^[0-9a-fA-F]{6}$/.test(trimmed) ? `#${trimmed}` : trimmed;
    if (/^#[0-9a-fA-F]{6}$/.test(withHash)) {
      return withHash.toUpperCase();
    }
    return null;
  }

  private fallbackCopy(text: string): boolean {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }
}
