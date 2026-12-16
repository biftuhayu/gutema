import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac } from 'node:crypto';
import { In, Repository } from 'typeorm';
import { SecurityAuditEvent } from './security-audit-event.entity';

export type SecurityAuditCategory = 'security' | 'system' | 'activity';

function categoryFilter(category: SecurityAuditCategory, alias?: string) {
  const eventType = alias ? `${alias}.eventType` : 'eventType';
  if (category === 'security') {
    return {
      expression: `${eventType} LIKE :authPrefix`,
      parameters: { authPrefix: 'auth.%' },
    };
  }
  if (category === 'system') {
    return {
      expression: `(${eventType} LIKE :systemPrefix OR ${eventType} LIKE :securityPrefix)`,
      parameters: { systemPrefix: 'system.%', securityPrefix: 'security.%' },
    };
  }
  return {
    expression: `(${eventType} LIKE :activityPrefix OR ${eventType} LIKE :userPrefix)`,
    parameters: { activityPrefix: 'activity.%', userPrefix: 'user.%' },
  };
}

@Injectable()
export class SecurityAuditService {
  constructor(
    @InjectRepository(SecurityAuditEvent)
    private readonly events: Repository<SecurityAuditEvent>,
    private readonly config: ConfigService,
  ) {}

  record(
    eventType: string,
    options: {
      actorUserId?: number | null;
      targetUserId?: number | null;
      ipAddress?: string;
      sessionId?: string | null;
      details?: string;
    } = {},
  ) {
    const ipHash = options.ipAddress
      ? createHmac('sha256', this.config.getOrThrow<string>('JWT_SECRET'))
          .update(options.ipAddress)
          .digest('hex')
      : null;
    return this.events.save(
      this.events.create({
        eventType,
        actorUserId: options.actorUserId ?? null,
        targetUserId: options.targetUserId ?? null,
        ipHash,
        sessionId: options.sessionId ?? null,
        details: options.details?.slice(0, 255) ?? null,
      }),
    );
  }

  async listRecent(limit = 100, category?: SecurityAuditCategory) {
    const query = this.events
      .createQueryBuilder('event')
      .orderBy('event.createdAt', 'DESC')
      .addOrderBy('event.id', 'DESC')
      .take(Math.max(1, Math.min(200, limit)));

    if (category) {
      const filter = categoryFilter(category);
      query.where(filter.expression, filter.parameters);
    }

    const events = await query.getMany();
    const logoutSessionIds = [
      ...new Set(
        events.flatMap((event) =>
          event.eventType === 'auth.logout' && event.sessionId
            ? [event.sessionId]
            : [],
        ),
      ),
    ];
    const loginEvents = logoutSessionIds.length
      ? await this.events.find({
          where: {
            eventType: 'auth.login_succeeded',
            sessionId: In(logoutSessionIds),
          },
          select: { sessionId: true, createdAt: true },
          order: { createdAt: 'ASC' },
        })
      : [];
    const loginBySession = new Map(
      loginEvents.map((event) => [event.sessionId, event.createdAt]),
    );

    return events.map(({ sessionId, ...event }) => {
      const loginAt =
        event.eventType === 'auth.logout' && sessionId
          ? loginBySession.get(sessionId)
          : undefined;
      const sessionDurationMinutes = loginAt
        ? Math.max(
            0,
            Math.round(
              (event.createdAt.getTime() - loginAt.getTime()) / 60_000,
            ),
          )
        : null;
      return { ...event, sessionDurationMinutes };
    });
  }

  deleteEvent(id: number, category: SecurityAuditCategory) {
    const filter = categoryFilter(category);
    return this.events
      .createQueryBuilder()
      .delete()
      .from(SecurityAuditEvent)
      .where('id = :id', { id })
      .andWhere(filter.expression, filter.parameters)
      .execute();
  }

  deleteCategory(category: SecurityAuditCategory) {
    const filter = categoryFilter(category);
    return this.events
      .createQueryBuilder()
      .delete()
      .from(SecurityAuditEvent)
      .where(filter.expression, filter.parameters)
      .execute();
  }
}
