import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SecurityController } from './security.controller';
import { SecuritySession } from './security-session.entity';
import { SecuritySettings } from './security-settings.entity';
import { SecurityService } from './security.service';

@Module({
  imports: [TypeOrmModule.forFeature([SecuritySettings, SecuritySession])],
  controllers: [SecurityController],
  providers: [SecurityService],
  exports: [SecurityService],
})
export class SecurityModule {}
