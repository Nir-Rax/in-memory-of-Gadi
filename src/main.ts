import { Component } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideRouter } from "@angular/router";
import { provideAnimations } from "@angular/platform-browser/animations";
import { provideHttpClient } from "@angular/common/http";
import { DesignCombinedComponent } from "./app/redesigns/design-combined/design-combined.component";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [DesignCombinedComponent],
  template: `<app-design-combined></app-design-combined>`,
})
export class App {}

bootstrapApplication(App, {
  providers: [provideRouter([]), provideAnimations(), provideHttpClient()],
}).catch((err) => console.error(err));
