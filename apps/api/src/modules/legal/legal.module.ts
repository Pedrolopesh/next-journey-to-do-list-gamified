import { Module } from '@nestjs/common';

import {
  AccountDeletionPageController,
  LegalDocumentsController,
  LegalPageController,
  SupportPageController,
} from './legal.controller.js';
import { LegalService } from './legal.service.js';

@Module({
  controllers: [
    LegalDocumentsController,
    LegalPageController,
    SupportPageController,
    AccountDeletionPageController,
  ],
  providers: [LegalService],
})
export class LegalModule {}
