import { BadRequestException, InternalServerErrorException, Injectable, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Resource, ResourceStatus, ResourceType } from './resource.entity';
import { User } from '../users/user.entity';

export const RESOURCE_TABLES = {
  home: 'resources-home',
  gutema: 'resources-gutema',
  biftu: 'resources-biftu',
  hayu: 'resources-hayu',
  asanti: 'resources-asanti',
  shared: 'resources-shared',
} as const;

export type ResourceTableName = typeof RESOURCE_TABLES[keyof typeof RESOURCE_TABLES];

type ResourceRow = {
  id: number | string;
  name: string;
  type: ResourceType;
  quantity: number | string;
  unit: string | null;
  status: ResourceStatus;
  location: string | null;
  color: string | null;
  date: string | Date | null;
  costPerDay: number | string;
  purchaseAmount: number | string;
  notes: string | null;
  createdById: number | string | null;
  createdAt: string | Date;
};

const ALL_TABLES = Object.values(RESOURCE_TABLES) as ResourceTableName[];
const TABLE_KEYS = (Object.keys(RESOURCE_TABLES) as (keyof typeof RESOURCE_TABLES)[])
  .filter((key) => key !== 'shared');
const BUSINESS_TABLES = ALL_TABLES.filter((table) => table !== RESOURCE_TABLES.home);
const RESOURCE_FIELDS = [
  'name',
  'type',
  'quantity',
  'unit',
  'status',
  'location',
  'color',
  'date',
  'costPerDay',
  'purchaseAmount',
  'notes',
  'createdById',
  'createdAt',
] as const;
const RESOURCE_ID_LOCK = 'gutema_resource_id_allocator';
const RESOURCE_SCHEMA_LOCK = 'gutema_resource_schema_migration';

@Injectable()
export class ResourceTablesService implements OnModuleInit {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async onModuleInit(): Promise<void> {
    const runner = this.dataSource.createQueryRunner();
    await runner.connect();
    let lockAcquired = false;
    try {
      const locks: { acquired: number | null }[] = await runner.query(
        'SELECT GET_LOCK(?, 10) AS acquired',
        [RESOURCE_SCHEMA_LOCK],
      );
      if (Number(locks[0]?.acquired) !== 1) {
        throw new ServiceUnavailableException('Could not prepare resource purchase tracking. Please restart the API.');
      }
      lockAcquired = true;

      await runner.query(
        `CREATE TABLE IF NOT EXISTS ${this.quote(RESOURCE_TABLES.shared)} LIKE ${this.quote(RESOURCE_TABLES.asanti)}`,
      );

      for (const table of ALL_TABLES) {
        const columns: { count: number | string }[] = await runner.query(
          `SELECT COUNT(*) AS count FROM information_schema.columns
           WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
          [table, 'purchaseAmount'],
        );
        if (Number(columns[0]?.count ?? 0) === 0) {
          try {
            await runner.query(
              `ALTER TABLE ${this.quote(table)} ADD COLUMN \`purchaseAmount\` DECIMAL(12, 2) NOT NULL DEFAULT 0`,
            );
          } catch (error) {
            const verifiedColumns: { count: number | string }[] = await runner.query(
              `SELECT COUNT(*) AS count FROM information_schema.columns
               WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
              [table, 'purchaseAmount'],
            );
            if (Number(verifiedColumns[0]?.count ?? 0) === 0) throw error;
          }
        }

        const quantityColumns: {
          dataType: string;
          numericPrecision: number | string | null;
          numericScale: number | string | null;
        }[] = await runner.query(
          `SELECT DATA_TYPE AS dataType, NUMERIC_PRECISION AS numericPrecision,
                  NUMERIC_SCALE AS numericScale
           FROM information_schema.columns
           WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
          [table, 'quantity'],
        );
        const quantityColumn = quantityColumns[0];
        if (!quantityColumn) {
          throw new InternalServerErrorException(`Resource table "${table}" is missing its quantity column.`);
        }
        if (
          quantityColumn.dataType.toLowerCase() !== 'decimal'
          || Number(quantityColumn.numericPrecision) !== 15
          || Number(quantityColumn.numericScale) !== 3
        ) {
          await runner.query(
            `ALTER TABLE ${this.quote(table)} MODIFY COLUMN \`quantity\` DECIMAL(15, 3) NOT NULL DEFAULT 1`,
          );
        }

        const statusColumns: {
          dataType: string;
          columnType: string;
          isNullable: string;
          columnDefault: string | null;
        }[] = await runner.query(
          `SELECT DATA_TYPE AS dataType, COLUMN_TYPE AS columnType,
                  IS_NULLABLE AS isNullable, COLUMN_DEFAULT AS columnDefault
           FROM information_schema.columns
           WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
          [table, 'status'],
        );
        const statusColumn = statusColumns[0];
        if (!statusColumn) {
          throw new InternalServerErrorException(`Resource table "${table}" is missing its status column.`);
        }
        if (statusColumn.dataType.toLowerCase() === 'enum') {
          const enumValues = statusColumn.columnType.match(/'(?:\\.|[^'\\])*'/g);
          if (!enumValues?.length) {
            throw new InternalServerErrorException(`Resource table "${table}" has an invalid status enum.`);
          }
          const hadIdleStatus = enumValues.some((value) => value.toLowerCase() === "'idle'");
          const retainedEnumValues = enumValues.filter((value) => value.toLowerCase() !== "'idle'");
          if (hadIdleStatus) {
            await runner.query(
              `UPDATE ${this.quote(table)} SET \`status\` = ? WHERE \`status\` = ?`,
              [ResourceStatus.Available, 'idle'],
            );
          }
          const missingStatusValues = Object.values(ResourceStatus).filter((status) =>
            !retainedEnumValues.some((value) => value.toLowerCase() === `'${status}'`),
          );
          if (hadIdleStatus || missingStatusValues.length > 0) {
            const defaultClause = statusColumn.columnDefault === null
              ? statusColumn.isNullable === 'YES' ? 'DEFAULT NULL' : ''
              : `DEFAULT '${statusColumn.columnDefault.replace(/^'(.*)'$/, '$1').replace(/'/g, "''")}'`;
            await runner.query(
              `ALTER TABLE ${this.quote(table)} MODIFY COLUMN \`status\` ENUM(${[...retainedEnumValues, ...missingStatusValues.map((status) => `'${status}'`)].join(',')}) ${statusColumn.isNullable === 'YES' ? 'NULL' : 'NOT NULL'} ${defaultClause}`,
            );
          }
        }
      }
    } finally {
      if (lockAcquired) await runner.query('SELECT RELEASE_LOCK(?)', [RESOURCE_SCHEMA_LOCK]);
      await runner.release();
    }
  }

  async tableForUser(userId: number): Promise<ResourceTableName | null> {
    const user = await this.users.findOneBy({ id: userId });
    if (!user) return null;

    const accountName = user.name.trim().split(/\s+/)[0].toLowerCase();
    const key = TABLE_KEYS.find(
      (candidate) => candidate !== 'home' && candidate === accountName,
    );
    return key ? RESOURCE_TABLES[key] : null;
  }

  async tableForLocation(location: string | null | undefined): Promise<ResourceTableName> {
    const normalized = location?.trim().toLowerCase();
    if (!normalized || normalized === 'home') return RESOURCE_TABLES.home;

    const key = TABLE_KEYS.find((candidate) => candidate === normalized);
    return key && key !== 'home' ? RESOURCE_TABLES[key] : RESOURCE_TABLES.shared;
  }

  async list(table: ResourceTableName): Promise<Resource[]> {
    const rows: ResourceRow[] = await this.dataSource.query(
      `SELECT * FROM ${this.quote(table)} ORDER BY createdAt DESC, id DESC`,
    );
    return rows.map((row) => this.normalize(row));
  }

  async listBusinessTables(): Promise<Resource[]> {
    const rows = await Promise.all(BUSINESS_TABLES.map((table) => this.list(table)));
    return rows.flat();
  }

  async listTourResources(userId: number, ownedNames: string[]): Promise<Resource[]> {
    const table = await this.tableForUser(userId);
    const tables = new Set<ResourceTableName>([RESOURCE_TABLES.shared]);
    if (table && table !== RESOURCE_TABLES.home) tables.add(table);
    const resources = (await Promise.all([...tables].map((resourceTable) => this.list(resourceTable)))).flat();
    const homeNames = new Set(
      (await this.list(RESOURCE_TABLES.home)).map((resource) => resource.name.trim().toLowerCase()),
    );
    const owned = new Set(ownedNames.map((name) => name.trim().toLowerCase()));
    const seenNames = new Set<string>();
    return resources.filter((resource) => {
      const location = resource.location?.trim().toLowerCase();
      const name = resource.name.trim().toLowerCase();
      if (location === 'home' || !owned.has(location ?? '') || homeNames.has(name) || seenNames.has(name)) {
        return false;
      }
      seenNames.add(name);
      return true;
    });
  }

  async findById(id: number, tables: ResourceTableName[]) {
    const matches: { table: ResourceTableName; resource: Resource }[] = [];
    for (const table of tables) {
      const rows: ResourceRow[] = await this.dataSource.query(
        `SELECT * FROM ${this.quote(table)} WHERE id = ? LIMIT 1`,
        [id],
      );
      if (rows[0]) matches.push({ table, resource: this.normalize(rows[0]) });
    }
    if (matches.length > 1) {
      throw new InternalServerErrorException(`Resource ID ${id} is not unique across resource tables.`);
    }
    return matches[0] ?? null;
  }

  async findByIds(table: ResourceTableName, ids: number[]): Promise<Resource[]> {
    if (ids.length === 0) return [];
    const placeholders = ids.map(() => '?').join(', ');
    const rows: ResourceRow[] = await this.dataSource.query(
      `SELECT * FROM ${this.quote(table)} WHERE id IN (${placeholders})`,
      ids,
    );
    return rows.map((row) => this.normalize(row));
  }

  async create(table: ResourceTableName, values: Partial<Resource>, createdById: number): Promise<Resource> {
    const runner = this.dataSource.createQueryRunner();
    await runner.connect();
    let lockAcquired = false;
    try {
      const locks: { acquired: number | null }[] = await runner.query(
        'SELECT GET_LOCK(?, 10) AS acquired',
        [RESOURCE_ID_LOCK],
      );
      if (Number(locks[0]?.acquired) !== 1) {
        throw new ServiceUnavailableException('Could not allocate a unique resource ID. Please try again.');
      }
      lockAcquired = true;
      await runner.startTransaction();

      let maxId = 0;
      for (const candidate of ALL_TABLES) {
        const rows: { maxId: number | string | null }[] = await runner.query(
          `SELECT MAX(id) AS maxId FROM ${this.quote(candidate)}`,
        );
        maxId = Math.max(maxId, Number(rows[0]?.maxId ?? 0));
      }

      const id = maxId + 1;
      const resource = { ...values, id, createdById };
      const fields = RESOURCE_FIELDS.filter((field) => resource[field] !== undefined);
      const columns = ['id', ...fields];
      await runner.query(
        `INSERT INTO ${this.quote(table)} (${columns.map((column) => this.quoteColumn(column)).join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
        columns.map((column) => resource[column as keyof typeof resource]),
      );

      const rows: ResourceRow[] = await runner.query(
        `SELECT * FROM ${this.quote(table)} WHERE id = ?`,
        [id],
      );
      await runner.commitTransaction();
      return this.normalize(rows[0]);
    } catch (error) {
      if (runner.isTransactionActive) await runner.rollbackTransaction();
      throw error;
    } finally {
      if (lockAcquired) await runner.query('SELECT RELEASE_LOCK(?)', [RESOURCE_ID_LOCK]);
      await runner.release();
    }
  }

  async update(
    table: ResourceTableName,
    id: number,
    resource: Resource,
    changes: Partial<Resource>,
    targetTable: ResourceTableName,
  ): Promise<Resource> {
    const runner = this.dataSource.createQueryRunner();
    await runner.connect();
    try {
      await runner.startTransaction();
      const updated = { ...resource, ...changes };
      if (table !== targetTable) {
        await runner.manager.query(
          `INSERT INTO ${this.quote(targetTable)} (${this.allColumns()}) VALUES (${this.allValues()})`,
          this.rowValues(updated),
        );
        await this.moveTourReferences(runner.manager, table, targetTable, id);
        await runner.manager.query(`DELETE FROM ${this.quote(table)} WHERE id = ?`, [id]);
      } else {
        const fields = RESOURCE_FIELDS.filter((field) => changes[field] !== undefined);
        if (fields.length) {
          await runner.manager.query(
            `UPDATE ${this.quote(table)} SET ${fields.map((field) => `${this.quoteColumn(field)} = ?`).join(', ')} WHERE id = ?`,
            [...fields.map((field) => updated[field]), id],
          );
        }
      }

      const rows: ResourceRow[] = await runner.manager.query(
        `SELECT * FROM ${this.quote(targetTable)} WHERE id = ?`,
        [id],
      );
      await runner.commitTransaction();
      return this.normalize(rows[0]);
    } catch (error) {
      if (runner.isTransactionActive) await runner.rollbackTransaction();
      throw error;
    } finally {
      await runner.release();
    }
  }

  async remove(table: ResourceTableName, id: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.query(
        'DELETE FROM tour_resources WHERE resourceTable = ? AND resourcesId = ?',
        [table, id],
      );
      await manager.query(`DELETE FROM ${this.quote(table)} WHERE id = ?`, [id]);
    });
  }

  async distinctLocations(): Promise<string[]> {
    const names = new Set<string>();
    for (const table of ALL_TABLES) {
      const rows: { location: string | null }[] = await this.dataSource.query(
        `SELECT DISTINCT location FROM ${this.quote(table)} WHERE location IS NOT NULL AND TRIM(location) <> ''`,
      );
      for (const row of rows) if (row.location) names.add(row.location);
    }
    return [...names];
  }

  async countAtLocation(location: string): Promise<number> {
    let count = 0;
    for (const table of ALL_TABLES) {
      const rows: { count: number | string }[] = await this.dataSource.query(
        `SELECT COUNT(*) AS count FROM ${this.quote(table)} WHERE LOWER(TRIM(location)) = LOWER(TRIM(?))`,
        [location],
      );
      count += Number(rows[0]?.count ?? 0);
    }
    return count;
  }

  async renameLocation(manager: EntityManager, currentName: string, nextName: string): Promise<void> {
    for (const table of ALL_TABLES) {
      await manager.query(
        `UPDATE ${this.quote(table)} SET location = ? WHERE LOWER(location) = LOWER(?)`,
        [nextName, currentName],
      );
    }
  }

  private async moveTourReferences(
    manager: EntityManager,
    currentTable: ResourceTableName,
    nextTable: ResourceTableName,
    id: number,
  ): Promise<void> {
    const columns: { COLUMN_NAME: string }[] = await manager.query(
      `SELECT COLUMN_NAME FROM information_schema.columns
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tour_resources'
       AND COLUMN_NAME IN ('resourceTable', 'resourcesAsantiId', 'resourcesId')`,
    );
    const columnNames = new Set(columns.map((column) => column.COLUMN_NAME));
    if (columnNames.has('resourceTable') && columnNames.has('resourcesId')) {
      await manager.query(
        'UPDATE tour_resources SET resourceTable = ? WHERE resourceTable = ? AND resourcesId = ?',
        [nextTable, currentTable, id],
      );
      return;
    }

    if (currentTable === RESOURCE_TABLES.asanti && columnNames.has('resourcesAsantiId')) {
      const rows: { count: number | string }[] = await manager.query(
        'SELECT COUNT(*) AS count FROM tour_resources WHERE resourcesAsantiId = ?',
        [id],
      );
      if (Number(rows[0]?.count ?? 0) > 0) {
        throw new BadRequestException('Cannot move a resource while its tour links use the legacy table format.');
      }
    }
  }

  private normalize(row: ResourceRow): Resource {
    const date = row.date instanceof Date ? row.date.toISOString().slice(0, 10) : row.date;
    const createdAt = row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt);
    return {
      id: Number(row.id),
      name: row.name,
      type: row.type,
      quantity: Number(row.quantity),
      unit: row.unit,
      status: row.status,
      location: row.location,
      color: row.color,
      date,
      costPerDay: Number(row.costPerDay),
      purchaseAmount: Number(row.purchaseAmount ?? 0),
      notes: row.notes,
      createdById: row.createdById == null ? null : Number(row.createdById),
      createdAt,
    };
  }

  private quote(table: ResourceTableName): string {
    if (!ALL_TABLES.includes(table)) throw new InternalServerErrorException('Unknown resource table.');
    return `\`${table}\``;
  }

  private quoteColumn(column: string): string {
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(column)) {
      throw new InternalServerErrorException('Invalid resource column.');
    }
    return `\`${column}\``;
  }

  private allColumns(): string {
    return ['id', ...RESOURCE_FIELDS].map((field) => this.quoteColumn(field)).join(', ');
  }

  private allValues(): string {
    return ['id', ...RESOURCE_FIELDS].map(() => '?').join(', ');
  }

  private rowValues(resource: Resource): unknown[] {
    return [
      resource.id,
      resource.name,
      resource.type,
      resource.quantity,
      resource.unit,
      resource.status,
      resource.location,
      resource.color,
      resource.date,
      resource.costPerDay,
      resource.purchaseAmount,
      resource.notes,
      resource.createdById,
      resource.createdAt,
    ];
  }
}
