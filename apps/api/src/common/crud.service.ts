import { NotFoundException } from '@nestjs/common';
import { DeepPartial, FindManyOptions, ObjectLiteral, Repository } from 'typeorm';

/** MySQL returns DECIMAL as string; convert to number. */
export const decimal = {
  to: (v?: number) => v,
  from: (v: string | null) => (v == null ? v : parseFloat(v)),
};

export class CrudService<T extends ObjectLiteral> {
  constructor(protected repo: Repository<T>) {}

  findAll(options?: FindManyOptions<T>) {
    return this.repo.find(options);
  }

  async findOne(id: number, relations: string[] = []): Promise<T> {
    const entity = await this.repo.findOne({ where: { id } as any, relations });
    if (!entity) throw new NotFoundException('Not found');
    return entity;
  }

  create(data: DeepPartial<T>) {
    return this.repo.save(this.repo.create(data));
  }

  async update(id: number, data: DeepPartial<T>) {
    const entity = await this.findOne(id);
    return this.repo.save(this.repo.merge(entity, data));
  }

  async remove(id: number) {
    const entity = await this.findOne(id);
    await this.repo.remove(entity);
    return { deleted: true };
  }
}
