import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import {
  type CreatePersonalTokenRequest,
  createPersonalTokenRequestSchema,
  type CreatePersonalTokenResponse,
  type PersonalTokensResponse,
} from '@nextjourney/contracts';
import { z } from 'zod';

import { CurrentUserId } from '../../common/current-user.decorator.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { PersonalTokensService } from './personal-tokens.service.js';

/** Token management only works with the app session: these routes declare no token scope. */
@Controller('me/tokens')
export class PersonalTokensController {
  constructor(@Inject(PersonalTokensService) private readonly tokens: PersonalTokensService) {}

  @Post()
  create(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(createPersonalTokenRequestSchema))
    body: CreatePersonalTokenRequest,
  ): Promise<CreatePersonalTokenResponse> {
    return this.tokens.create(userId, body);
  }

  @Get()
  async list(@CurrentUserId() userId: string): Promise<PersonalTokensResponse> {
    return { tokens: await this.tokens.list(userId) };
  }

  @Delete(':id')
  @HttpCode(204)
  async revoke(
    @CurrentUserId() userId: string,
    @Param('id', new ZodValidationPipe(z.uuid())) id: string,
  ): Promise<void> {
    await this.tokens.revoke(userId, id);
  }
}
