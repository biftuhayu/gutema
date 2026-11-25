import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Resource } from './resource.entity';
import { ResourceDisposal } from './resource-disposal.entity';
import { ResourceLocationSettings } from './resource-location-settings.entity';
import { ResourceLocationsController, ResourceLocationsService } from './resource-locations.controller';
import { ResourcesController, ResourcesService } from './resources.controller';
import { User } from '../users/user.entity';
import { ResourceTablesService } from './resource-tables.service';

@Module({
  imports: [TypeOrmModule.forFeature([Resource, ResourceDisposal, ResourceLocationSettings, User])],
  controllers: [ResourcesController, ResourceLocationsController],
  providers: [ResourcesService, ResourceLocationsService, ResourceTablesService],
  exports: [TypeOrmModule, ResourceLocationsService, ResourceTablesService],
})
export class ResourcesModule {}
