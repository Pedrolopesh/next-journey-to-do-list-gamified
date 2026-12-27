import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  type Category,
  type CreateCategoryRequest,
  createCategoryRequestSchema,
  deleteCategoryQuerySchema,
  type ReorderRequest,
  reorderRequestSchema,
  type UpdateCategoryRequest,
  updateCategoryRequestSchema,
} from '@nextjourney/contracts';
import type { z } from 'zod';

import { CurrentUserId } from '../../common/current-user.decorator.js';
import { Scopes } from '../../common/scopes.decorator.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { CategoriesService } from './categories.service.js';

@Controller('categories')
export class CategoriesController {
  constructor(@Inject(CategoriesService) private readonly categories: CategoriesService) {}

  @Get()
  @Scopes('categories:read')
  list(@CurrentUserId() userId: string): Promise<Category[]> {
    return this.categories.list(userId);
  }

  @Post()
  @Scopes('categories:write')
  create(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(createCategoryRequestSchema)) body: CreateCategoryRequest,
  ): Promise<Category> {
    return this.categories.create(userId, body);
  }

  /** New order of the categories. Declared before `:id` so it is not read as an id. */
  @Put('order')
  @Scopes('categories:write')
  @HttpCode(204)
  async reorder(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(reorderRequestSchema)) body: ReorderRequest,
  ): Promise<void> {
    await this.categories.reorder(userId, body.ids);
  }

  @Patch(':id')
  @Scopes('categories:write')
  update(
    @CurrentUserId() userId: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(updateCategoryRequestSchema)) body: UpdateCategoryRequest,
  ): Promise<Category> {
    return this.categories.update(userId, id, body);
  }

  @Delete(':id')
  @Scopes('categories:write')
  @HttpCode(204)
  async remove(
    @CurrentUserId() userId: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query(new ZodValidationPipe(deleteCategoryQuerySchema))
    query: z.infer<typeof deleteCategoryQuerySchema>,
  ): Promise<void> {
    await this.categories.remove(userId, id, query.moveTo);
  }
}
