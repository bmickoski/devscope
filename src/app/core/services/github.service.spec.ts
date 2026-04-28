import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { GithubRepo, GithubService, GithubUser } from './github.service';

const apiUrl = 'https://api.github.com';

const createUser = (overrides: Partial<GithubUser> = {}): GithubUser => ({
  login: 'bmickoski',
  avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4',
  html_url: 'https://github.com/bmickoski',
  name: 'Bojan Mickoski',
  bio: 'Building things',
  location: 'Skopje',
  followers: 42,
  public_repos: 12,
  ...overrides,
});

const createRepo = (overrides: Partial<GithubRepo> = {}): GithubRepo => ({
  id: 1,
  name: 'devscope',
  full_name: 'bmickoski/devscope',
  html_url: 'https://github.com/bmickoski/devscope',
  description: 'GitHub stats visualizer',
  stargazers_count: 10,
  language: 'TypeScript',
  fork: false,
  owner: {
    login: 'bmickoski',
  },
  ...overrides,
});

describe('GithubService', () => {
  let service: GithubService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), GithubService],
    });

    service = TestBed.inject(GithubService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  describe('getUser', () => {
    it('returns a GitHub user', async () => {
      const user = createUser();
      const result = firstValueFrom(service.getUser('bmickoski'));

      const request = http.expectOne(`${apiUrl}/users/bmickoski`);
      expect(request.request.method).toBe('GET');
      request.flush(user);

      await expect(result).resolves.toEqual(user);
    });

    it('errors for 404 responses', async () => {
      const result = firstValueFrom(service.getUser('missing-user'));

      const request = http.expectOne(`${apiUrl}/users/missing-user`);
      request.flush({ message: 'Not Found' }, { status: 404, statusText: 'Not Found' });

      await expect(result).rejects.toBeInstanceOf(HttpErrorResponse);
    });

    it('errors for 403 responses', async () => {
      const result = firstValueFrom(service.getUser('bmickoski'));

      const request = http.expectOne(`${apiUrl}/users/bmickoski`);
      request.flush({ message: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });

      await expect(result).rejects.toBeInstanceOf(HttpErrorResponse);
    });
  });

  describe('getRepos', () => {
    it('returns repositories', async () => {
      const repos = [createRepo()];
      const result = firstValueFrom(service.getRepos('bmickoski'));

      const request = http.expectOne(`${apiUrl}/users/bmickoski/repos?per_page=100&sort=updated`);
      expect(request.request.method).toBe('GET');
      request.flush(repos);

      await expect(result).resolves.toEqual(repos);
    });

    it('encodes special characters in usernames', async () => {
      const result = firstValueFrom(service.getRepos('user name'));

      const request = http.expectOne(`${apiUrl}/users/user%20name/repos?per_page=100&sort=updated`);
      request.flush([]);

      await expect(result).resolves.toEqual([]);
    });
  });

  describe('getLanguageBreakdown', () => {
    it('aggregates language bytes across repositories', async () => {
      const repos = [createRepo({ id: 1, name: 'first' }), createRepo({ id: 2, name: 'second' })];
      const result = firstValueFrom(service.getLanguageBreakdown('bmickoski'));

      http.expectOne(`${apiUrl}/users/bmickoski/repos?per_page=100&sort=updated`).flush(repos);
      http.expectOne(`${apiUrl}/repos/bmickoski/first/languages`).flush({ TypeScript: 500, JavaScript: 300 });
      http.expectOne(`${apiUrl}/repos/bmickoski/second/languages`).flush({ TypeScript: 200 });

      await expect(result).resolves.toEqual([
        { name: 'TypeScript', bytes: 700 },
        { name: 'JavaScript', bytes: 300 },
      ]);
    });

    it('returns an empty array when there are no repositories', async () => {
      const result = firstValueFrom(service.getLanguageBreakdown('bmickoski'));

      http.expectOne(`${apiUrl}/users/bmickoski/repos?per_page=100&sort=updated`).flush([]);

      await expect(result).resolves.toEqual([]);
    });

    it('skips forked repositories when fetching languages', async () => {
      const repos = [
        createRepo({ id: 1, name: 'source', fork: false }),
        createRepo({ id: 2, name: 'forked', fork: true }),
      ];
      const result = firstValueFrom(service.getLanguageBreakdown('bmickoski'));

      http.expectOne(`${apiUrl}/users/bmickoski/repos?per_page=100&sort=updated`).flush(repos);
      http.expectOne(`${apiUrl}/repos/bmickoski/source/languages`).flush({ TypeScript: 100 });
      http.expectNone(`${apiUrl}/repos/bmickoski/forked/languages`);

      await expect(result).resolves.toEqual([{ name: 'TypeScript', bytes: 100 }]);
    });
  });

  describe('getTopRepoCommitDays', () => {
    it('aggregates commit activity for the top repository by stars', async () => {
      const repos = [
        createRepo({ id: 1, name: 'small', stargazers_count: 1 }),
        createRepo({ id: 2, name: 'popular', stargazers_count: 50 }),
      ];
      const result = firstValueFrom(service.getTopRepoCommitDays('bmickoski'));

      http.expectOne(`${apiUrl}/users/bmickoski/repos?per_page=100&sort=updated`).flush(repos);
      http.expectOne(`${apiUrl}/repos/bmickoski/popular/stats/commit_activity`).flush([
        { total: 28, week: 1, days: [1, 2, 3, 4, 5, 6, 7] },
        { total: 35, week: 2, days: [7, 6, 5, 4, 3, 2, 1] },
      ]);
      http.expectNone(`${apiUrl}/repos/bmickoski/small/stats/commit_activity`);

      await expect(result).resolves.toEqual([
        { day: 'Sun', commits: 8 },
        { day: 'Mon', commits: 8 },
        { day: 'Tue', commits: 8 },
        { day: 'Wed', commits: 8 },
        { day: 'Thu', commits: 8 },
        { day: 'Fri', commits: 8 },
        { day: 'Sat', commits: 8 },
      ]);
    });

    it('returns an empty array when there are no repositories', async () => {
      const result = firstValueFrom(service.getTopRepoCommitDays('bmickoski'));

      http.expectOne(`${apiUrl}/users/bmickoski/repos?per_page=100&sort=updated`).flush([]);

      await expect(result).resolves.toEqual([]);
    });
  });

  describe('getErrorMessage', () => {
    it('returns the not found message for 404 errors', () => {
      const error = new HttpErrorResponse({ status: 404, statusText: 'Not Found' });

      expect(service.getErrorMessage(error, 'Fallback')).toBe('GitHub user not found. Check the username and try again.');
    });

    it('returns the rate limit message for 403 errors', () => {
      const error = new HttpErrorResponse({ status: 403, statusText: 'Forbidden' });

      expect(service.getErrorMessage(error, 'Fallback')).toBe('GitHub API rate limit reached. Please try again later.');
    });

    it('returns fallback for unknown HttpErrorResponse statuses', () => {
      const error = new HttpErrorResponse({ status: 500, statusText: 'Server Error' });

      expect(service.getErrorMessage(error, 'Fallback')).toBe('Fallback');
    });

    it('returns fallback for non-HttpErrorResponse errors', () => {
      expect(service.getErrorMessage(new Error('Boom'), 'Fallback')).toBe('Fallback');
    });
  });
});
