import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: `
    <section class="state empty">
      <strong>{{ title() }}</strong>
      <p>{{ message() }}</p>
    </section>
  `,
  styles: `
    .state { border: 1px dashed var(--border); border-radius: 1.25rem; padding: 1rem; background: var(--surface-soft); }
    strong { display: block; color: var(--text); margin-bottom: 0.35rem; }
    p { margin: 0; color: var(--muted); line-height: 1.5; }
  `,
})
export class EmptyStateComponent {
  readonly title = input('Nothing to show yet');
  readonly message = input.required<string>();
}
