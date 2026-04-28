import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, distinctUntilChanged, map, merge, of, startWith, switchMap, tap } from 'rxjs';
import { errorState, loadingState, successState } from '../../core/services/load-state';
import { GithubRepo, GithubService, GithubUser, LanguageSlice, CommitDayTotal } from '../../core/services/github.service';
import { ActivityChartComponent } from './activity-chart/activity-chart.component';
import { LanguageChartComponent } from './language-chart/language-chart.component';
import { TopReposComponent } from './top-repos/top-repos.component';
import { UserCardComponent } from './user-card/user-card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';

@Component({
  selector: 'app-stats',
  imports: [
    ActivityChartComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    LanguageChartComponent,
    SkeletonComponent,
    TopReposComponent,
    UserCardComponent,
  ],
  templateUrl: './stats.component.html',
  styleUrl: './stats.component.scss',
})
export class StatsComponent {
  private readonly github = inject(GithubService);
  private readonly immediateSearch$ = new Subject<string>();

  readonly username = signal(
    new URLSearchParams(window.location.search).get('user')?.trim() || 'bmickoski',
  );

  readonly isDebouncing = signal(false);

  private readonly username$ = merge(
    toObservable(this.username).pipe(
      map((u) => u.trim()),
      debounceTime(400),
      tap(() => this.isDebouncing.set(false)),
      distinctUntilChanged(),
    ),
    this.immediateSearch$,
  ).pipe(
    distinctUntilChanged(),
    tap((u) => {
      const params = new URLSearchParams(window.location.search);
      u ? params.set('user', u) : params.delete('user');
      const qs = params.toString();
      window.history.replaceState({}, '', qs ? `?${qs}` : window.location.pathname);
    }),
  );

  readonly userState = toSignal(
    this.username$.pipe(
      switchMap((username) =>
        username.length > 0
          ? this.github.getUser(username).pipe(
              map((user) => successState<GithubUser>(user)),
              startWith(loadingState<GithubUser>()),
              catchError((error: unknown) =>
                of(errorState<GithubUser>(this.github.getErrorMessage(error, 'Unable to load this GitHub profile.'))),
              ),
            )
          : of(errorState<GithubUser>('Enter a GitHub username to begin.')),
      ),
    ),
    { initialValue: loadingState<GithubUser>() },
  );

  readonly reposState = toSignal(
    this.username$.pipe(
      switchMap((username) =>
        username.length > 0
          ? this.github.getRepos(username).pipe(
              map((repos) => successState<readonly GithubRepo[]>(repos)),
              startWith(loadingState<readonly GithubRepo[]>()),
              catchError((error: unknown) =>
                of(errorState<readonly GithubRepo[]>(this.github.getErrorMessage(error, 'Unable to load repositories.'))),
              ),
            )
          : of(errorState<readonly GithubRepo[]>('Enter a GitHub username to load repositories.')),
      ),
    ),
    { initialValue: loadingState<readonly GithubRepo[]>() },
  );

  readonly languageState = toSignal(
    this.username$.pipe(
      switchMap((username) =>
        username.length > 0
          ? this.github.getLanguageBreakdown(username).pipe(
              map((languages) => successState<readonly LanguageSlice[]>(languages)),
              startWith(loadingState<readonly LanguageSlice[]>()),
              catchError((error: unknown) =>
                of(errorState<readonly LanguageSlice[]>(this.github.getErrorMessage(error, 'Unable to load language data.'))),
              ),
            )
          : of(errorState<readonly LanguageSlice[]>('Enter a GitHub username to load languages.')),
      ),
    ),
    { initialValue: loadingState<readonly LanguageSlice[]>() },
  );

  readonly activityState = toSignal(
    this.username$.pipe(
      switchMap((username) =>
        username.length > 0
          ? this.github.getTopRepoCommitDays(username).pipe(
              map((activity) => successState<readonly CommitDayTotal[]>(activity)),
              startWith(loadingState<readonly CommitDayTotal[]>()),
              catchError((error: unknown) =>
                of(errorState<readonly CommitDayTotal[]>(this.github.getErrorMessage(error, 'Unable to load commit activity.'))),
              ),
            )
          : of(errorState<readonly CommitDayTotal[]>('Enter a GitHub username to load commit activity.')),
      ),
    ),
    { initialValue: loadingState<readonly CommitDayTotal[]>() },
  );

  readonly topRepos = computed(() => {
    const repos = this.reposState().data ?? [];
    return [...repos]
      .filter((repo) => !repo.fork)
      .sort((first, second) => second.stargazers_count - first.stargazers_count)
      .slice(0, 6);
  });

  readonly loading = computed(() =>
    [this.userState(), this.reposState(), this.languageState(), this.activityState()].some(
      (state) => state.status === 'loading',
    ),
  );

  readonly error = computed(() => this.userState().error);

  updateUsername(event: Event): void {
    const input = event.target;
    if (input instanceof HTMLInputElement) {
      this.username.set(input.value);
      this.isDebouncing.set(true);
    }
  }

  searchNow(): void {
    const value = this.username().trim();
    if (value) {
      this.isDebouncing.set(false);
      this.immediateSearch$.next(value);
    }
  }
}
