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
  type CheckRequest,
  checkRequestSchema,
  type CheckResult,
  type CreateItemRequest,
  createItemRequestSchema,
  type HistoryQuery,
  historyQuerySchema,
  type HistoryResponse,
  type Item,
  itemTypeSchema,
  localDateSchema,
  type ReorderRequest,
  reorderRequestSchema,
  type UpdateItemRequest,
  updateItemRequestSchema,
} from '@nextjourney/contracts';
import { z } from 'zod';

import { CurrentUserId } from '../../common/current-user.decorator.js';
import { Scopes } from '../../common/scopes.decorator.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { ChecksService } from './checks.service.js';
import { ItemsService } from './items.service.js';

const listQuerySchema = z.object({
  type: itemTypeSchema.optional(),
  date: localDateSchema.optional(),
});

@Controller('items')
export class ItemsController {
  constructor(
    @Inject(ItemsService) private readonly items: ItemsService,
    @Inject(ChecksService) private readonly checks: ChecksService,
  ) {}

  @Get()
  @Scopes('items:read')
  list(
    @CurrentUserId() userId: string,
    @Query(new ZodValidationPipe(listQuerySchema)) query: z.infer<typeof listQuerySchema>,
  ): Promise<Item[]> {
    return this.items.list(userId, query.type, query.date);
  }

  /** Task history. Declared before `:id` so it is not read as an id. */
  @Get('history')
  @Scopes('progress:read')
  history(
    @CurrentUserId() userId: string,
    @Query(new ZodValidationPipe(historyQuerySchema)) query: HistoryQuery,
  ): Promise<HistoryResponse> {
    return this.items.history(userId, query.before, query.limit);
  }

  @Post()
  @Scopes('items:write')
  create(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(createItemRequestSchema)) body: CreateItemRequest,
  ): Promise<Item> {
    return this.items.create(userId, body);
  }

  /** New order of one kind of item. Declared before `:id` so it is not read as an id. */
  @Put('order')
  @Scopes('items:write')
  @HttpCode(204)
  async reorder(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(reorderRequestSchema)) body: ReorderRequest,
  ): Promise<void> {
    await this.items.reorder(userId, body.ids);
  }

  @Patch(':id')
  @Scopes('items:write')
  update(
    @CurrentUserId() userId: string,
    @Param('id', new ParseUUIDPipe()) itemId: string,
    @Body(new ZodValidationPipe(updateItemRequestSchema)) body: UpdateItemRequest,
  ): Promise<Item> {
    return this.items.update(userId, itemId, body);
  }

  @Delete(':id')
  @Scopes('items:write')
  @HttpCode(204)
  async remove(
    @CurrentUserId() userId: string,
    @Param('id', new ParseUUIDPipe()) itemId: string,
  ): Promise<void> {
    await this.items.remove(userId, itemId);
  }

  @Post(':id/checks')
  @Scopes('items:write')
  @HttpCode(200)
  check(
    @CurrentUserId() userId: string,
    @Param('id', new ParseUUIDPipe()) itemId: string,
    @Body(new ZodValidationPipe(checkRequestSchema)) body: CheckRequest,
  ): Promise<CheckResult> {
    return this.checks.check(userId, itemId, body.checkId);
  }

  @Delete(':id/checks/:checkId')
  @Scopes('items:write')
  undo(
    @CurrentUserId() userId: string,
    @Param('id', new ParseUUIDPipe()) itemId: string,
    @Param('checkId', new ParseUUIDPipe()) checkId: string,
  ): Promise<CheckResult> {
    return this.checks.undo(userId, itemId, checkId);
  }
}
