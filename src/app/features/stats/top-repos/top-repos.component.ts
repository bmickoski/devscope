import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import type { GithubRepo } from '../../../core/services/github.service';

@Component({
  selector: 'app-top-repos',
  imports: [DecimalPipe],
  template: `
    <section class="panel">
      <header>
        <p>Repositories</p>
        <h2>Top starred projects</h2>
      </header>
      <div class="repo-grid">
        @for (repo of repos(); track repo.id) {
          <article class="repo-card">
            <a [href]="repo.html_url" target="_blank" rel="noopener">{{ repo.name }}</a>
            <p>{{ repo.description || 'No description provided.' }}</p>
            <footer>
              <span class="stars">{{ repo.stargazers_count | number }} stars</span>
              @if (repo.language) {
                <span class="language">{{ repo.language }}</span>
              }
            </footer>
          </article>
        }
      </div>
    </section>
  `,
  styleUrl: './top-repos.component.scss',
})
export class TopReposComponent {
  readonly repos = input.required<readonly GithubRepo[]>();
}
