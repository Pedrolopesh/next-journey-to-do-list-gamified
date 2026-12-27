import { Body, Controller, Get, HttpCode, Inject, Post } from '@nestjs/common';
import {
  type Achievement,
  type AckAchievements,
  ackAchievementsSchema,
} from '@nextjourney/contracts';

import { Clock } from '../../common/clock.js';
import { CurrentUserId } from '../../common/current-user.decorator.js';
import { Scopes } from '../../common/scopes.decorator.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { localDay } from '../progression/domain/index.js';
import { AchievementsService } from './achievements.service.js';

@Controller('achievements')
export class AchievementsController {
  constructor(
    @Inject(AchievementsService) private readonly achievements: AchievementsService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  @Get()
  @Scopes('progress:read')
  async list(@CurrentUserId() userId: string): Promise<Achievement[]> {
    const user = await this.prisma.user.findFirstOrThrow({
      where: { id: userId, deletedAt: null },
      select: { timezone: true },
    });
    const now = this.clock.now();
    return this.achievements.list(userId, user.timezone, now, localDay(now, user.timezone));
  }

  /** The app showed the modal for these achievements: confirms only the user's own. */
  @Post('ack')
  @HttpCode(204)
  async ack(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(ackAchievementsSchema)) body: AckAchievements,
  ): Promise<void> {
    await this.achievements.ack(userId, body.slugs);
  }
}
