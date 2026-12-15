import { ChangeDetectionStrategy, Component, computed, input, model, output, signal } from '@angular/core';
import { NgClass } from '@angular/common';
import { IconComponent } from './icon';
import { IconName } from './icon-paths';
import { ImgUrlPipe } from '../pipes/img-url.pipe';
import { orderBadge, titleCase } from './shop';

/** A product photo, or a neutral placeholder if it is missing or fails to load. */
@Component({
  selector: 'app-product-image',
  imports: [IconComponent, ImgUrlPipe],
  host: { class: 'block overflow-hidden bg-subtle' },
  template: `
    @if (src() && !failed()) {
      <img [src]="src() | imgUrl" [alt]="alt()" loading="lazy" (error)="failed.set(true)" class="h-full w-full object-cover" />
    } @else {
      <div class="flex h-full w-full items-center justify-center text-muted" role="img" [attr.aria-label]="alt()">
        <app-icon name="image-off" class="h-6 w-6" [strokeWidth]="1.5" />
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductImageComponent {
  src = input<string | null | undefined>();
  alt = input('');
  failed = signal(false);
}

@Component({
  selector: 'app-stars',
  imports: [IconComponent],
  template: `
    <div class="flex items-center gap-0.5" [attr.aria-label]="value().toFixed(1) + ' out of 5'">
      @for (i of [1, 2, 3, 4, 5]; track i) {
        <app-icon name="star" [class]="size() + (i <= rounded() ? ' fill-fg text-fg' : ' text-line-strong')" [strokeWidth]="1.5" />
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StarsComponent {
  value = input(0);
  size = input('h-4 w-4');
  rounded = computed(() => Math.round(this.value()));
}

@Component({
  selector: 'app-page-header',
  template: `
    <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{{ title() }}</h1>
        @if (description()) {
          <p class="mt-1.5 text-sm text-muted">{{ description() }}</p>
        }
      </div>
      <div class="flex items-center gap-2"><ng-content /></div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeaderComponent {
  title = input.required<string>();
  description = input<string | null | undefined>();
}

@Component({
  selector: 'app-empty-state',
  imports: [IconComponent],
  template: `
    <div class="card flex flex-col items-center px-6 py-16 text-center">
      <div class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-subtle text-muted">
        <app-icon [name]="icon()" class="h-5 w-5" />
      </div>
      <h3 class="text-base font-semibold text-fg">{{ title() }}</h3>
      @if (description()) {
        <p class="mt-1 max-w-sm text-sm text-muted">{{ description() }}</p>
      }
      <div class="mt-6 empty:hidden"><ng-content /></div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  icon = input.required<IconName>();
  title = input.required<string>();
  description = input<string>();
}

@Component({
  selector: 'app-status-badge',
  imports: [NgClass],
  template: `<span class="badge" [ngClass]="badgeClass()">{{ label() }}</span>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBadgeComponent {
  status = input.required<string>();
  badgeClass = computed(() => orderBadge(this.status()));
  label = computed(() => titleCase(this.status()));
}

@Component({
  selector: 'app-quantity-stepper',
  imports: [IconComponent],
  template: `
    <div class="inline-flex items-center rounded-lg border border-line-strong">
      <button type="button" class="icon-btn h-9 w-9 rounded-r-none" (click)="set(value() - 1)" [disabled]="value() <= min()" aria-label="Decrease quantity">
        <app-icon name="minus" class="h-3.5 w-3.5" />
      </button>
      <span class="w-9 text-center text-sm font-medium tabular-nums">{{ value() }}</span>
      <button type="button" class="icon-btn h-9 w-9 rounded-l-none" (click)="set(value() + 1)" [disabled]="value() >= max()" aria-label="Increase quantity">
        <app-icon name="plus" class="h-3.5 w-3.5" />
      </button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuantityStepperComponent {
  value = model(1);
  min = input(1);
  max = input(99);
  changed = output<number>();

  set(n: number) {
    const next = Math.min(this.max(), Math.max(this.min(), n));
    if (next === this.value()) return;
    this.value.set(next);
    this.changed.emit(next);
  }
}

@Component({
  selector: 'app-stat',
  template: `
    <div class="card h-full p-5">
      <p class="text-sm text-muted">{{ label() }}</p>
      <p class="mt-2 text-2xl font-semibold tracking-tight tabular-nums" [class.text-danger]="tone() === 'danger'" [class.text-fg]="tone() !== 'danger'">{{ value() }}</p>
      @if (hint()) {
        <p class="mt-1 text-xs text-muted">{{ hint() }}</p>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatComponent {
  label = input.required<string>();
  value = input.required<string | number>();
  hint = input<string>();
  tone = input<'default' | 'danger'>('default');
}

@Component({
  selector: 'app-loading-block',
  template: `
    <div class="space-y-3">
      @for (r of rowsArray(); track $index) {
        <div class="skeleton h-16"></div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingBlockComponent {
  rows = input(3);
  rowsArray = computed(() => Array.from({ length: this.rows() }));
}
