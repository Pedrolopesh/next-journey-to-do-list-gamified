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
  categorySchema,
  type CreateCategoryRequest,
  createCategoryRequestSchema,
  deleteCategoryQuerySchema,
  type ReorderRequest,
  reorderRequestSchema,
  type UpdateCategoryRequest,
  updateCategoryRequestSchema,
} from '@nextjourney/contracts';
import { z } from 'zod';

import { ApiDoc } from '../../common/api-doc.js';
import { CurrentUserId } from '../../common/current-user.decorator.js';
import { Scopes } from '../../common/scopes.decorator.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { CategoriesService } from './categories.service.js';

@Controller('categories')
export class CategoriesController {
  constructor(@Inject(CategoriesService) private readonly categories: CategoriesService) {}

  @Get()
  @ApiDoc({
    summary: 'Lista as categorias da conta',
    response: { status: 200, schema: z.array(categorySchema) },
  })
  @Scopes('categories:read')
  list(@CurrentUserId() userId: string): Promise<Category[]> {
    return this.categories.list(userId);
  }

  @Post()
  @ApiDoc({
    summary: 'Cria uma categoria',
    body: createCategoryRequestSchema,
    response: { status: 201, schema: categorySchema },
  })
  @Scopes('categories:write')
  create(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(createCategoryRequestSchema)) body: CreateCategoryRequest,
  ): Promise<Category> {
    return this.categories.create(userId, body);
  }

  /** New order of the categories. Declared before `:id` so it is not read as an id. */
  @Put('order')
  @ApiDoc({
    summary: 'Define a nova ordem das categorias',
    body: reorderRequestSchema,
    response: { status: 204 },
  })
  @Scopes('categories:write')
  @HttpCode(204)
  async reorder(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(reorderRequestSchema)) body: ReorderRequest,
  ): Promise<void> {
    await this.categories.reorder(userId, body.ids);
  }

  @Patch(':id')
  @ApiDoc({
    summary: 'Altera uma categoria',
    body: updateCategoryRequestSchema,
    response: { status: 200, schema: categorySchema },
  })
  @Scopes('categories:write')
  update(
    @CurrentUserId() userId: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(updateCategoryRequestSchema)) body: UpdateCategoryRequest,
  ): Promise<Category> {
    return this.categories.update(userId, id, body);
  }

  @Delete(':id')
  @ApiDoc({
    summary: 'Exclui uma categoria',
    query: {
      schema: deleteCategoryQuerySchema,
      descriptions: { moveTo: 'Category that receives the items' },
    },
    response: { status: 204 },
  })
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
