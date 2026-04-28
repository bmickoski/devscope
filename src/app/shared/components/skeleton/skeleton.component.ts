import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-skeleton',
  template: `
    <section class="skeleton-card" [attr.aria-label]="label()">
      @for (row of rowsArray(); track row) {
        <span class="skeleton-line" [class.short]="row % 3 === 0"></span>
      }
    </section>
  `,
  styles: `
    .skeleton-card { border: 1px solid var(--border); border-radius: 1.25rem; padding: 1rem; background: var(--surface); }
    .skeleton-line { display: block; height: 0.9rem; margin-block: 0.75rem; border-radius: 999px; background: linear-gradient(90deg, var(--skeleton-a), var(--skeleton-b), var(--skeleton-a)); background-size: 220% 100%; animation: shimmer 1.25s ease-in-out infinite; }
    .skeleton-line.short { width: 58%; }
    @keyframes shimmer { to { background-position-x: -220%; } }
  `,
})
export class SkeletonComponent {
  readonly rows = input(4);
  readonly label = input('Loading section');

  readonly rowsArray = computed(() =>
    Array.from({ length: this.rows() }, (_, index) => index),
  );
}
