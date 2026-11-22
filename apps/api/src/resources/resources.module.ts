import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Resource } from './resource.entity';
import { ResourceLocationSettings } from './resource-location-settings.entity';
import { ResourceLocationsController, ResourceLocationsService } from './resource-locations.controller';
import { ResourcesController, ResourcesService } from './resources.controller';
import { User } from '../users/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Resource, ResourceLocationSettings, User])],
  controllers: [ResourcesController, ResourceLocationsController],
  providers: [ResourcesService, ResourceLocationsService],
  exports: [TypeOrmModule, ResourceLocationsService],
})
export class ResourcesModule {}
