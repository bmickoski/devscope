import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export const githubAuthInterceptor: HttpInterceptorFn = (req, next) => {
  if (!environment.githubToken) return next(req);

  return next(
    req.clone({
      setHeaders: {
        Authorization: `Bearer ${environment.githubToken}`,
      },
    }),
  );
};
