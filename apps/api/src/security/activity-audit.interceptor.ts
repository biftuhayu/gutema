import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { catchError, concatMap, from, map, of } from 'rxjs';
import { SecurityAuditService } from './security-audit.service';

type AuthenticatedRequest = Request & {
  user?: { id: number };
  route?: { path?: string | string[] };
};

@Injectable()
export class ActivityAuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(ActivityAuditInterceptor.name);

  constructor(private readonly audit: SecurityAuditService) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ) {
    if (context.getType() !== 'http') return next.handle();

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const method = request.method.toUpperCase();
    if (
      !request.user?.id ||
      !['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)
    ) {
      return next.handle();
    }

    const routePath = Array.isArray(request.route?.path)
      ? request.route.path.join('|')
      : request.route?.path;
    const path = `${request.baseUrl}${routePath ?? request.path}`;
    if (
      /(^|\/)security-settings(\/|$)/i.test(path) ||
      /(^|\/)auth\/(?:login|logout|session\/activity|me\/mfa|me\/change-password|me\/verify-password)(?:\/|$)/i.test(
        path,
      )
    ) {
      return next.handle();
    }

    const details = `${method} ${path}`.slice(0, 255);
    return next.handle().pipe(
      concatMap((result) =>
        from(
          this.audit.record('activity.api_action', {
            actorUserId: request.user?.id,
            ipAddress: request.ip,
            details,
          }),
        ).pipe(
          map(() => result),
          catchError((cause: unknown) => {
            this.logger.error(
              'Could not record a successful user activity event.',
              cause instanceof Error ? cause.stack : String(cause),
            );
            return of(result);
          }),
        ),
      ),
    );
  }
}
