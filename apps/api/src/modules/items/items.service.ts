import { Inject, Injectable } from '@nestjs/common';
import {
  type CreateItemRequest,
  ERROR_CODES,
  type HistoryResponse,
  type Item as ItemDto,
  type ItemType,
  type UpdateItemRequest,
} from '@nextjourney/contracts';

import { AppError } from '../../common/app-error.js';
import { Clock } from '../../common/clock.js';
import { mergeOrder } from '../../common/reorder.js';
import type { Item } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AchievementsService } from '../achievements/achievements.service.js';
import {
  addDays,
  calculateStreak,
  dayOfWeek,
  isOverdue,
  localDay,
} from '../progression/domain/index.js';

/** Monday of the week of a local date (the week runs Monday to Sunday). */
function inicioDaSemana(date: string): string {
  const dow = dayOfWeek(date);
  return addDays(date, dow === 0 ? -6 : 1 - dow);
}

@Injectable()
export class ItemsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(Clock) private readonly clock: Clock,
    @Inject(AchievementsService) private readonly achievements: AchievementsService,
  ) {}

  /** Lists the user's items with the state of the day (done, overdue, streak, counters). */
  async list(
    userId: string,
    type: ItemType | undefined,
    date: string | undefined,
  ): Promise<ItemDto[]> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { timezone: true },
    });
    if (!user) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Usuário não encontrado');

    const hoje = date ?? localDay(this.clock.now(), user.timezone);
    const semana = inicioDaSemana(hoje);

    const items = await this.prisma.item.findMany({
      where: {
        userId,
        deletedAt: null,
        ...(type ? { type } : {}),
        // a checked to-do leaves the list and goes to the history
        OR: [{ type: { not: 'todo' } }, { completedAt: null }],
      },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    });
    if (items.length === 0) return [];

    const checks = await this.prisma.itemCheck.findMany({
      where: { userId, itemId: { in: items.map((item) => item.id) }, revertedAt: null },
      select: { id: true, itemId: true, checkedOn: true, checkedAt: true },
      orderBy: { checkedAt: 'asc' },
    });
    const daysByItem = new Map<string, string[]>();
    const lastToday = new Map<string, string>();
    for (const check of checks) {
      const list = daysByItem.get(check.itemId) ?? [];
      list.push(check.checkedOn);
      daysByItem.set(check.itemId, list);
      if (check.checkedOn === hoje) lastToday.set(check.itemId, check.id); // the latest wins
    }

    const now = this.clock.now();
    return items.map((item) =>
      this.toDto(item, daysByItem.get(item.id) ?? [], hoje, semana, now, lastToday.get(item.id)),
    );
  }

  /**
   * History: completed to-dos (they left the list), newest first. Only the user's own; paginated by
   * `before` (completion instant).
   */
  async history(
    userId: string,
    before: string | undefined,
    limit: number,
  ): Promise<HistoryResponse> {
    const rows = await this.prisma.item.findMany({
      where: {
        userId,
        deletedAt: null,
        type: 'todo',
        completedAt: { not: null, ...(before ? { lt: new Date(before) } : {}) },
      },
      select: {
        id: true,
        title: true,
        categoryId: true,
        difficulty: true,
        completedAt: true,
        notes: true,
        dueAt: true,
        createdAt: true,
      },
      orderBy: { completedAt: 'desc' },
      take: limit + 1,
    });
    const page = rows.slice(0, limit);
    const checks = await this.prisma.itemCheck.findMany({
      where: { userId, itemId: { in: page.map((row) => row.id) }, revertedAt: null },
      select: { id: true, itemId: true },
      orderBy: { checkedAt: 'asc' },
    });
    const checkByItem = new Map(checks.map((check) => [check.itemId, check.id]));
    const items = page.map((row) => ({
      id: row.id,
      title: row.title,
      categoryId: row.categoryId,
      difficulty: row.difficulty,
      completedAt: (row.completedAt as Date).toISOString(),
      checkId: checkByItem.get(row.id) ?? null,
      notes: row.notes,
      dueAt: row.dueAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    }));
    return {
      items,
      nextCursor: rows.length > limit ? (items.at(-1)?.completedAt ?? null) : null,
    };
  }

  async create(userId: string, input: CreateItemRequest): Promise<ItemDto> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { timezone: true },
    });
    if (!user) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Usuário não encontrado');

    // The user can only use their own categories (IDOR).
    const category = await this.prisma.category.findFirst({
      where: { id: input.categoryId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!category) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Categoria não encontrada');

    const now = this.clock.now();
    const hoje = localDay(now, user.timezone);
    const item = await this.prisma.$transaction(async (tx) => {
      // A new item goes to the end of its list, after any order the person already chose
      const last = await tx.item.aggregate({
        where: { userId, type: input.type, deletedAt: null },
        _max: { position: true },
      });
      const created = await tx.item.create({
        data: {
          userId,
          categoryId: input.categoryId,
          type: input.type,
          position: (last._max.position ?? -1) + 1,
          title: input.title,
          notes: input.notes ?? null,
          difficulty: input.difficulty,
          scheduleDays: input.type === 'daily' ? input.scheduleDays : [],
          dueAt: input.type === 'todo' && input.dueAt ? new Date(input.dueAt) : null,
          createdOn: hoje,
        },
      });
      await tx.userStats.update({ where: { userId }, data: { itemsCreated: { increment: 1 } } });
      await this.achievements.evaluate(tx, { userId, timezone: user.timezone, now, hoje });
      return created;
    });
    return this.toDto(item, [], hoje, inicioDaSemana(hoje), this.clock.now());
  }

  /**
   * Edits an item. The type never changes; frequency only for dailies and due date only for to-dos.
   */
  async update(userId: string, itemId: string, input: UpdateItemRequest): Promise<ItemDto> {
    const item = await this.prisma.item.findFirst({
      where: { id: itemId, userId, deletedAt: null },
    });
    if (!item) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Item não encontrado');
    if (input.scheduleDays !== undefined && item.type !== 'daily') {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Só diários têm frequência');
    }
    if (input.dueAt !== undefined && item.type !== 'todo') {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Só tarefas têm prazo');
    }
    if (input.categoryId) {
      const category = await this.prisma.category.findFirst({
        where: { id: input.categoryId, userId, deletedAt: null },
        select: { id: true },
      });
      if (!category) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Categoria não encontrada');
    }
    const updated = await this.prisma.item.update({
      where: { id: itemId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.difficulty !== undefined ? { difficulty: input.difficulty } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        ...(input.scheduleDays !== undefined ? { scheduleDays: input.scheduleDays } : {}),
        ...(input.dueAt !== undefined ? { dueAt: input.dueAt ? new Date(input.dueAt) : null } : {}),
      },
    });
    const user = await this.prisma.user.findFirstOrThrow({
      where: { id: userId },
      select: { timezone: true },
    });
    const now = this.clock.now();
    const hoje = localDay(now, user.timezone);
    const checks = await this.prisma.itemCheck.findMany({
      where: { itemId, revertedAt: null },
      select: { id: true, checkedOn: true },
      orderBy: { checkedAt: 'asc' },
    });
    const lastToday = checks.filter((check) => check.checkedOn === hoje).at(-1)?.id;
    return this.toDto(
      updated,
      checks.map((check) => check.checkedOn),
      hoje,
      inicioDaSemana(hoje),
      now,
      lastToday,
    );
  }

  /**
   * Saves the order the person chose for one kind of item. The ids must be the user's and of a single
   * type; items missing from the request keep their order after the listed ones.
   */
  async reorder(userId: string, ids: string[]): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const chosen = await tx.item.findMany({
        where: { id: { in: ids }, userId, deletedAt: null },
        select: { id: true, type: true },
      });
      if (chosen.length !== ids.length) {
        throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Item não encontrado');
      }
      const type = chosen[0]?.type;
      if (!type || chosen.some((item) => item.type !== type)) {
        throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Os itens devem ser do mesmo tipo');
      }
      const current = await tx.item.findMany({
        where: { userId, type, deletedAt: null },
        select: { id: true, position: true },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      });
      const order = mergeOrder(
        current.map((item) => item.id),
        ids,
      );
      const before = new Map(current.map((item) => [item.id, item.position]));
      // Only the rows whose place changed are written: a drag moves a few rows, not the whole list
      for (const [position, id] of order.entries()) {
        if (before.get(id) !== position)
          await tx.item.update({ where: { id }, data: { position } });
      }
    });
  }

  /** Soft delete: the EXP history is kept (RF-16). */
  async remove(userId: string, itemId: string): Promise<void> {
    const result = await this.prisma.item.updateMany({
      where: { id: itemId, userId, deletedAt: null },
      data: { deletedAt: this.clock.now() },
    });
    if (result.count === 0) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Item não encontrado');
  }

  private toDto(
    item: Item,
    checkedDays: string[],
    hoje: string,
    semana: string,
    now: Date,
    lastCheckId: string | undefined = undefined,
  ): ItemDto {
    const checksToday = checkedDays.filter((day) => day === hoje).length;
    const checksThisWeek = checkedDays.filter((day) => day >= semana && day <= hoje).length;
    const isDaily = item.type === 'daily';

    return {
      id: item.id,
      type: item.type,
      title: item.title,
      notes: item.notes,
      categoryId: item.categoryId,
      difficulty: item.difficulty,
      scheduleDays: isDaily ? item.scheduleDays : null,
      dueAt: item.dueAt ? item.dueAt.toISOString() : null,
      doneToday: item.type === 'todo' ? false : checksToday > 0,
      overdue: !isDaily
        ? item.type === 'todo' &&
          item.dueAt !== null &&
          item.completedAt === null &&
          item.dueAt < now
        : isOverdue(
            {
              scheduleDays: item.scheduleDays,
              createdOn: item.createdOn,
              lastCheckedOn: item.lastCheckedOn,
            },
            hoje,
          ),
      streak: isDaily
        ? calculateStreak(
            {
              scheduleDays: item.scheduleDays,
              createdOn: item.createdOn,
              checkedDays: checkedDays,
            },
            hoje,
          )
        : 0,
      checksToday,
      checksThisWeek,
      lastCheckId: lastCheckId ?? null,
    };
  }
}
