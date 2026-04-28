export interface LoadState<T> {
  readonly status: 'loading' | 'success' | 'error';
  readonly data: T | null;
  readonly error: string | null;
}

export const loadingState = <T>(): LoadState<T> => ({
  status: 'loading',
  data: null,
  error: null,
});

export const successState = <T>(data: T): LoadState<T> => ({
  status: 'success',
  data,
  error: null,
});

export const errorState = <T>(error: string): LoadState<T> => ({
  status: 'error',
  data: null,
  error,
});
