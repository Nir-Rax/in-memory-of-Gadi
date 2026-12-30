import { Inject, Injectable, PLATFORM_ID } from "@angular/core";
import { isPlatformBrowser } from "@angular/common";
import { BehaviorSubject } from "rxjs";
import { Candle } from "../interfaces/candle.interface";

@Injectable({
  providedIn: "root",
})
export class MemorialCandleService {
  private readonly sheetsUrl =
    "https://sheets.googleapis.com/v4/spreadsheets/1pzSxmmsoz1V4hKIB3ZCHp1OroVXozez4SwdyFGxORc4/values/Sheet1!A2:D9999?key=AIzaSyB9snCYAJlQimk-9GLtulfGVOcGkqLu46M";
  private readonly submitUrl =
    "https://docs.google.com/forms/d/e/1FAIpQLSf56kZG6j7tIcAlq0iyU5qmUy57f_jvTWPjOCWQGDndxBHeNg/formResponse";

  private candlesSubject = new BehaviorSubject<Candle[]>([]);
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private loaded = false;

  candles$ = this.candlesSubject.asObservable();
  loading$ = this.loadingSubject.asObservable();

  constructor(@Inject(PLATFORM_ID) private platformId: object) {}

  async ensureLoaded(): Promise<void> {
    if (!isPlatformBrowser(this.platformId) || this.loaded) {
      return;
    }
    this.loaded = true;
    this.loadingSubject.next(true);

    try {
      const response = await fetch(this.sheetsUrl);
      const data = await response.json();
      const rows: any[][] = Array.isArray(data?.values) ? data.values : [];

      const parsed: Candle[] = rows
        .map((row) => {
          let date: Date;
          try {
            if (row[0]) {
              const [datePart] = String(row[0]).split(" ");
              const [day, month, year] = datePart.split("/").map(Number);
              date = new Date(year, month - 1, day);
            } else {
              date = new Date();
            }
            if (isNaN(date.getTime())) {
              date = new Date();
            }
          } catch {
            date = new Date();
          }

          return {
            deceasedName: row[0] || "גדי",
            submitterName: (row[1] || "").trim(),
            lightingDate: date,
            message: (row[2] || "").trim(),
          };
        })
        .filter((c) => c.submitterName || c.message);

      parsed.sort((a, b) => b.lightingDate.getTime() - a.lightingDate.getTime());
      this.candlesSubject.next(parsed);
    } catch (error) {
      console.error("Error loading candles:", error);
      this.candlesSubject.next([]);
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async lightCandle(name: string, message: string): Promise<boolean> {
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }
    const cleanName = name.trim();
    const cleanMessage = message.trim();
    if (!cleanName) {
      return false;
    }

    const formData = new FormData();
    formData.append("entry.1124576045", cleanName);
    formData.append("entry.1236492616", cleanMessage);

    const newCandle: Candle = {
      submitterName: cleanName,
      message: cleanMessage,
      lightingDate: new Date(),
      deceasedName: "גדי",
    };

    try {
      await fetch(this.submitUrl, {
        method: "POST",
        mode: "no-cors",
        body: formData,
      });
      const current = this.candlesSubject.value;
      this.candlesSubject.next([newCandle, ...current]);
      return true;
    } catch (error) {
      console.error("Error submitting candle:", error);
      return false;
    }
  }
}
