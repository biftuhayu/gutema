import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { BlogModule } from './blog/blog.module';
import { BooksModule } from './books/books.module';
import { JwtAuthGuard, PasswordChangeGuard, RolesGuard } from './common/guards';
import { DnsAddressModule } from './dns-address/dns-address.module';
import { FinanceModule } from './finance/finance.module';
import { InvestmentsModule } from './investments/investments.module';
import { PhoneBookModule } from './phone-book/phone-book.module';
import { ResourcesModule } from './resources/resources.module';
import { SecurityModule } from './security/security.module';
import { ToursModule } from './tours/tours.module';
import { UsersModule } from './users/users.module';
import { ActivityAuditInterceptor } from './security/activity-audit.interceptor';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        type: 'mysql' as const,
        host: c.get<string>('DB_HOST', 'localhost'),
        port: Number(c.get<string>('DB_PORT', '3306')),
        username: c.get<string>('DB_USER', 'root'),
        password: c.get<string>('DB_PASS', ''),
        database: c.get<string>('DB_NAME', 'gutema'),
        autoLoadEntities: true,
        synchronize: c.get<string>('DB_SYNC', 'true') === 'true',
      }),
    }),
    UsersModule,
    AuthModule,
    BlogModule,
    BooksModule,
    DnsAddressModule,
    ResourcesModule,
    PhoneBookModule,
    FinanceModule,
    InvestmentsModule,
    ToursModule,
    SecurityModule,
  ],
  providers: [
    // Everything needs a login unless marked @Public(); roles are then checked per route.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PasswordChangeGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_INTERCEPTOR, useClass: ActivityAuditInterceptor },
  ],
})
export class AppModule {}
