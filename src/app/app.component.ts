import { Component, afterNextRender } from "@angular/core";
import { CommonModule } from "@angular/common";
import { DesignCombinedComponent } from "./redesigns/design-combined/design-combined.component";
import { TvCinemaComponent } from "./redesigns/tv-cinema/tv-cinema.component";
import { detectTvMode, exitTvModeToSite } from "./redesigns/tv-mode.util";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [CommonModule, DesignCombinedComponent, TvCinemaComponent],
  template: `
    <app-tv-cinema
      *ngIf="isTvMode; else regularSite"
      (exitTvMode)="onExitTvMode()"
    ></app-tv-cinema>
    <ng-template #regularSite>
      <app-design-combined></app-design-combined>
    </ng-template>
  `,
})
export class App {
  isTvMode = false;

  constructor() {
    afterNextRender(() => {
      const detected = detectTvMode();
      this.isTvMode = detected.active;
      document.documentElement.classList.remove("gadi-tv-boot");
    });
  }

  onExitTvMode(): void {
    exitTvModeToSite();
    this.isTvMode = false;
  }
}
