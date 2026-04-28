import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import type { GithubUser } from '../../../core/services/github.service';

@Component({
  selector: 'app-user-card',
  template: `
    <article class="user-card">
      <img [src]="user().avatar_url" [alt]="user().login + ' avatar'" width="88" height="88" />
      <div class="profile">
        <p class="eyebrow">GitHub profile</p>
        <h2>{{ user().name || user().login }}</h2>
        <p class="login">@{{ user().login }}</p>
        @if (user().bio) {
          <p class="bio">{{ user().bio }}</p>
        }
        <div class="meta">
          @if (user().location) {
            <span>{{ user().location }}</span>
          }
          <span>{{ user().followers | number }} followers</span>
          <span>{{ user().public_repos | number }} public repos</span>
        </div>
        <a [href]="user().html_url" target="_blank" rel="noopener">View on GitHub</a>
      </div>
    </article>
  `,
  styleUrl: './user-card.component.scss',
  imports: [DecimalPipe],
})
export class UserCardComponent {
  readonly user = input.required<GithubUser>();
}
