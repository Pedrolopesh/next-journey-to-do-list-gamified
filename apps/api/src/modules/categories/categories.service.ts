import { Inject, Injectable } from '@nestjs/common';
import {
  type Category,
  type CreateCategoryRequest,
  ERROR_CODES,
  MAX_CATEGORIES,
  type UpdateCategoryRequest,
} from '@nextjourney/contracts';

import { AppError } from '../../common/app-error.js';
import { mergeOrder } from '../../common/reorder.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AchievementsService } from '../achievements/achievements.service.js';

const toDto = (c: { id: string; name: string; color: string; position: number }): Category => ({
  id: c.id,
  name: c.name,
  color: c.color,
  position: c.position,
});

@Injectable()
export class CategoriesService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AchievementsService) private readonly achievements: AchievementsService,
  ) {}

  async list(userId: string): Promise<Category[]> {
    const rows = await this.prisma.category.findMany({
      where: { userId, deletedAt: null },
      orderBy: { position: 'asc' },
    });
    return rows.map(toDto);
  }

  async create(userId: string, input: CreateCategoryRequest): Promise<Category> {
    const count = await this.prisma.category.count({ where: { userId, deletedAt: null } });
    if (count >= MAX_CATEGORIES) {
      throw new AppError(409, 'CATEGORY_LIMIT', `Limite de ${MAX_CATEGORIES} categorias`);
    }
    // After the last one, even when earlier categories were deleted (their positions are not reused)
    const end = await this.prisma.category.aggregate({
      where: { userId },
      _max: { position: true },
    });
    const last = (end._max.position ?? -1) + 1;
    const created = await this.prisma.category.create({
      data: { userId, name: input.name, color: input.color, position: last },
    });
    await this.prisma.userStats.update({
      where: { userId },
      data: { categoriesCreated: { increment: 1 } },
    });
    await this.achievements.evaluateFor(userId);
    return toDto(created);
  }

  async update(userId: string, id: string, input: UpdateCategoryRequest): Promise<Category> {
    const result = await this.prisma.category.updateMany({
      where: { id, userId, deletedAt: null },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.color !== undefined ? { color: input.color } : {}),
      },
    });
    if (result.count === 0)
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Categoria não encontrada');
    const row = await this.prisma.category.findUniqueOrThrow({ where: { id } });
    return toDto(row);
  }

  /** Saves the order of the categories: the lists and the filters follow it. Unlisted ones keep their place after. */
  async reorder(userId: string, ids: string[]): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.category.findMany({
        where: { userId, deletedAt: null },
        select: { id: true, position: true },
        orderBy: { position: 'asc' },
      });
      const known = new Set(current.map((category) => category.id));
      if (!ids.every((id) => known.has(id))) {
        throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Categoria não encontrada');
      }
      const order = mergeOrder(
        current.map((category) => category.id),
        ids,
      );
      const before = new Map(current.map((category) => [category.id, category.position]));
      for (const [position, id] of order.entries()) {
        if (before.get(id) !== position)
          await tx.category.update({ where: { id }, data: { position } });
      }
    });
  }

  /** Deleting a category with active items requires a destination category (`moveTo`). */
  async remove(userId: string, id: string, moveTo: string | undefined): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const category = await tx.category.findFirst({ where: { id, userId, deletedAt: null } });
      if (!category) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Categoria não encontrada');

      const remaining = await tx.category.count({ where: { userId, deletedAt: null } });
      if (remaining <= 1) {
        throw new AppError(409, 'LAST_CATEGORY', 'É preciso manter pelo menos uma categoria');
      }

      const itemCount = await tx.item.count({
        where: {
          categoryId: id,
          userId,
          deletedAt: null,
          // only active items block deletion: a completed to-do already left the list
          OR: [{ type: { not: 'todo' } }, { completedAt: null }],
        },
      });
      if (itemCount > 0) {
        if (!moveTo || moveTo === id) {
          throw new AppError(
            409,
            'CATEGORY_HAS_ITEMS',
            'Informe a categoria de destino dos itens (moveTo)',
          );
        }
        const target = await tx.category.findFirst({
          where: { id: moveTo, userId, deletedAt: null },
        });
        if (!target)
          throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Categoria de destino não encontrada');
        await tx.item.updateMany({
          where: { categoryId: id, userId },
          data: { categoryId: moveTo },
        });
      }
      await tx.category.update({ where: { id }, data: { deletedAt: new Date() } });
    });
  }
}
