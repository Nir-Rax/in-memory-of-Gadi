import { Component, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideRouter } from "@angular/router";
import { NavbarComponent } from "./app/components/navbar/navbar.component";
import { HeroComponent } from "./app/components/hero/hero.component";
import { AboutComponent } from "./app/components/about/about.component";
import { GalleryComponent } from "./app/components/gallery/gallery.component";
import { VideosComponent } from "./app/components/videos/videos.component";
import { BattleStoryComponent } from "./app/components/battle-story/battle-story.component";
import { StoriesComponent } from "./app/components/stories/stories.component";
import { FooterComponent } from "./app/components/footer/footer.component";
import { NgbModule } from "@ng-bootstrap/ng-bootstrap";
import { importProvidersFrom } from "@angular/core";
import { provideAnimations } from "@angular/platform-browser/animations";
import { CandleMemorialComponent } from "./app/components/candle-memorial/candle-memorial.component";
import { provideHttpClient } from "@angular/common/http";
import { DesignStoneGoldComponent } from "./app/redesigns/design-stone-gold/design-stone-gold.component";
import { DesignCandlelightComponent } from "./app/redesigns/design-candlelight/design-candlelight.component";
import { DesignHeritageComponent } from "./app/redesigns/design-heritage/design-heritage.component";
import { DesignId, DesignSwitcherComponent } from "./app/redesigns/design-switcher/design-switcher.component";

const QUERY_TO_DESIGN: Record<string, DesignId> = {
  "1": "stone-gold",
  "stone-gold": "stone-gold",
  "2": "candlelight",
  "candlelight": "candlelight",
  "3": "heritage",
  "heritage": "heritage",
};

const DESIGN_TO_QUERY: Record<DesignId, string | null> = {
  original: null,
  "stone-gold": "1",
  candlelight: "2",
  heritage: "3",
};

@Component({
  selector: "app-root",
  standalone: true,
  imports: [
    CommonModule,
    NavbarComponent,
    HeroComponent,
    AboutComponent,
    GalleryComponent,
    VideosComponent,
    BattleStoryComponent,
    StoriesComponent,
    FooterComponent,
    CandleMemorialComponent,
    DesignStoneGoldComponent,
    DesignCandlelightComponent,
    DesignHeritageComponent,
    DesignSwitcherComponent,
  ],
  template: `
    <ng-container *ngIf="activeDesign === 'original'">
      <app-navbar></app-navbar>
      <app-hero></app-hero>
      <app-about></app-about>
      <app-gallery></app-gallery>
      <app-videos></app-videos>
      <app-battle-story></app-battle-story>
      <!-- <app-stories></app-stories> -->
      <app-candle-memorial></app-candle-memorial>
      <app-footer></app-footer>
    </ng-container>

    <app-design-stone-gold *ngIf="activeDesign === 'stone-gold'"></app-design-stone-gold>
    <app-design-candlelight *ngIf="activeDesign === 'candlelight'"></app-design-candlelight>
    <app-design-heritage *ngIf="activeDesign === 'heritage'"></app-design-heritage>

    <app-design-switcher [activeDesign]="activeDesign" (selectDesign)="onSelectDesign($event)"></app-design-switcher>
  `,
})
export class App implements OnInit {
  activeDesign: DesignId = "original";

  ngOnInit(): void {
    const params = new URLSearchParams(window.location.search);
    const param = params.get("design");
    if (param && QUERY_TO_DESIGN[param]) {
      this.activeDesign = QUERY_TO_DESIGN[param];
    }
  }

  onSelectDesign(design: DesignId): void {
    this.activeDesign = design;
    const url = new URL(window.location.href);
    const queryVal = DESIGN_TO_QUERY[design];
    if (queryVal) {
      url.searchParams.set("design", queryVal);
    } else {
      url.searchParams.delete("design");
    }
    window.history.replaceState({}, "", url.toString());
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

bootstrapApplication(App, {
  providers: [importProvidersFrom(NgbModule), provideRouter([]), provideAnimations(), provideHttpClient()],
}).catch((err) => console.error(err));
