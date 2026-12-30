import { Component } from "@angular/core";
import { DesignCombinedComponent } from "./redesigns/design-combined/design-combined.component";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [DesignCombinedComponent],
  template: `<app-design-combined></app-design-combined>`,
})
export class App {}
