import { Body, Controller, Delete, Get, Injectable, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { Resource } from './resource.entity';
import { CreateResourceDto, UpdateResourceDto } from './resources.dto';

@Injectable()
export class ResourcesService extends CrudService<Resource> {
  constructor(@InjectRepository(Resource) repo: Repository<Resource>) {
    super(repo);
  }
}

@Controller('resources')
export class ResourcesController {
  constructor(private svc: ResourcesService) {}
  @Get() list() { return this.svc.findAll({ order: { createdAt: 'DESC' } }); }
  @Get(':id') one(@Param('id', ParseIntPipe) id: number) { return this.svc.findOne(id); }
  @Post() @Roles(Role.Admin, Role.Operator)
  create(@Body() dto: CreateResourceDto, @Req() req: any) {
    return this.svc.create({ ...dto, createdById: req.user.id });
  }
  @Patch(':id') @Roles(Role.Admin, Role.Operator)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateResourceDto) { return this.svc.update(id, dto); }
  @Delete(':id') @Roles(Role.Admin) remove(@Param('id', ParseIntPipe) id: number) { return this.svc.remove(id); }
}
