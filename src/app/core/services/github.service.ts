import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';

export interface GithubUser {
  readonly login: string;
  readonly avatar_url: string;
  readonly html_url: string;
  readonly name: string | null;
  readonly bio: string | null;
  readonly location: string | null;
  readonly followers: number;
  readonly public_repos: number;
}

export interface GithubRepo {
  readonly id: number;
  readonly name: string;
  readonly full_name: string;
  readonly html_url: string;
  readonly description: string | null;
  readonly stargazers_count: number;
  readonly language: string | null;
  readonly fork: boolean;
  readonly owner: {
    readonly login: string;
  };
}

export interface LanguageSlice {
  readonly name: string;
  readonly bytes: number;
}

export interface CommitActivityWeek {
  readonly total: number;
  readonly week: number;
  readonly days: readonly [number, number, number, number, number, number, number];
}

export interface CommitDayTotal {
  readonly day: string;
  readonly commits: number;
}

@Injectable({ providedIn: 'root' })
export class GithubService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'https://api.github.com';
  private readonly days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

  getUser(username: string): Observable<GithubUser> {
    return this.http.get<GithubUser>(`${this.apiUrl}/users/${encodeURIComponent(username)}`);
  }

  getRepos(username: string): Observable<readonly GithubRepo[]> {
    return this.http.get<readonly GithubRepo[]>(
      `${this.apiUrl}/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
    );
  }

  getRepoLanguages(owner: string, repo: string): Observable<Readonly<Record<string, number>>> {
    return this.http.get<Readonly<Record<string, number>>>(
      `${this.apiUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/languages`,
    );
  }

  getLanguageBreakdown(username: string): Observable<readonly LanguageSlice[]> {
    return this.getRepos(username).pipe(
      map((repos) => repos.filter((repo) => !repo.fork)),
      switchMap((repos) => {
        const requests = repos.map((repo) => this.getRepoLanguages(repo.owner.login, repo.name));
        return requests.length > 0 ? forkJoin(requests) : of<readonly Readonly<Record<string, number>>[]>([]);
      }),
      map((languageMaps) => this.toTopLanguageSlices(languageMaps)),
    );
  }

  getCommitActivity(owner: string, repo: string): Observable<readonly CommitActivityWeek[]> {
    return this.http.get<readonly CommitActivityWeek[]>(
      `${this.apiUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/stats/commit_activity`,
    );
  }

  getTopRepoCommitDays(username: string): Observable<readonly CommitDayTotal[]> {
    return this.getRepos(username).pipe(
      map((repos) => [...repos].filter((repo) => !repo.fork).sort(sortByStarsDesc)),
      switchMap((repos) => {
        const repo = repos[0];
        return repo ? this.getCommitActivity(repo.owner.login, repo.name) : of<readonly CommitActivityWeek[]>([]);
      }),
      map((weeks) => this.toCommitDayTotals(weeks)),
    );
  }

  getErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'GitHub user not found. Check the username and try again.';
    }

    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'GitHub API rate limit reached. Please try again later.';
    }

    return fallback;
  }

  private toTopLanguageSlices(languageMaps: readonly Readonly<Record<string, number>>[]): readonly LanguageSlice[] {
    const totals = new Map<string, number>();

    for (const languageMap of languageMaps) {
      for (const [language, bytes] of Object.entries(languageMap)) {
        totals.set(language, (totals.get(language) ?? 0) + bytes);
      }
    }

    const sorted = [...totals.entries()]
      .map(([name, bytes]) => ({ name, bytes }))
      .sort((first, second) => second.bytes - first.bytes);

    const top = sorted.slice(0, 6);
    const otherBytes = sorted.slice(6).reduce((sum, language) => sum + language.bytes, 0);

    return otherBytes > 0 ? [...top, { name: 'Other', bytes: otherBytes }] : top;
  }

  private toCommitDayTotals(weeks: readonly CommitActivityWeek[]): readonly CommitDayTotal[] {
    if (weeks.length === 0) return [];

    const totals = [0, 0, 0, 0, 0, 0, 0];

    for (const week of weeks) {
      week.days.forEach((count, index) => {
        totals[index] += count;
      });
    }

    return this.days.map((day, index) => ({ day, commits: totals[index] }));
  }
}

const sortByStarsDesc = (first: GithubRepo, second: GithubRepo): number =>
  second.stargazers_count - first.stargazers_count;
