import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac } from 'node:crypto';
import { Repository } from 'typeorm';
import { SecurityAuditEvent } from './security-audit-event.entity';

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
        details: options.details?.slice(0, 255) ?? null,
      }),
    );
  }

  listRecent(limit = 100) {
    return this.events.find({
      order: { createdAt: 'DESC', id: 'DESC' },
      take: Math.max(1, Math.min(200, limit)),
    });
  }
}
