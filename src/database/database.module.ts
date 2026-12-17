import { Global, Module } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { RetentionCleanupService } from './retention-cleanup.service';

@Global()
@Module({
  providers: [DatabaseService, RetentionCleanupService],
  exports: [DatabaseService, RetentionCleanupService],
})
export class DatabaseModule {}
