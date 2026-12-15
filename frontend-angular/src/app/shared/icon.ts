import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, input } from '@angular/core';
import { ICONS, IconName } from './icon-paths';

/** A Lucide icon, drawn with the current text colour. Size it with Tailwind classes, e.g. class="h-4 w-4". */
@Component({
  selector: 'app-icon',
  template: '',
  host: { class: 'inline-block shrink-0', 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconComponent {
  name = input.required<IconName>();
  strokeWidth = input(2);
  private el = inject(ElementRef<HTMLElement>);

  constructor() {
    // The shapes are static strings from icon-paths.ts, so writing them directly is safe.
    effect(() => {
      this.el.nativeElement.innerHTML =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" ` +
        `stroke-width="${this.strokeWidth()}" stroke-linecap="round" stroke-linejoin="round" class="block h-full w-full">` +
        `${ICONS[this.name()]}</svg>`;
    });
  }
}
