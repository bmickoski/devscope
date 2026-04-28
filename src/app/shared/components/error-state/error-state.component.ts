import { Component, input } from '@angular/core';

@Component({
  selector: 'app-error-state',
  template: `
    <section class="state error" role="alert">
      <strong>{{ title() }}</strong>
      <p>{{ message() }}</p>
    </section>
  `,
  styles: `
    .state { border: 1px solid color-mix(in srgb, #ef4444 40%, var(--border)); border-radius: 1.25rem; padding: 1rem; background: color-mix(in srgb, #ef4444 8%, var(--surface)); }
    strong { display: block; color: var(--text); margin-bottom: 0.35rem; }
    p { margin: 0; color: var(--muted); line-height: 1.5; }
  `,
})
export class ErrorStateComponent {
  readonly title = input('Something went wrong');
  readonly message = input.required<string>();
}
