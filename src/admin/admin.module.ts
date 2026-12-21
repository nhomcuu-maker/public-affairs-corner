import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminController } from './admin.controller';
import { AdminGuard } from './admin.guard';
import { AdminService } from './admin.service';
import { WorkflowService } from './workflow.service';
import { EvidenceIntakeService } from './evidence-intake.service';
import { AutoCheckService } from './auto-check.service';
import { OfficialFeedController } from './official-feed.controller';
import { OfficialFeedService } from './official-feed.service';
import { AdminManagementController } from './admin-management.controller';
import { AdminManagementService } from './admin-management.service';
import { AdminDiagnosticsService } from './admin-diagnostics.service';
import { ValidityRefreshService } from './validity-refresh.service';

@Module({
  imports: [AuthModule],
  controllers: [AdminController, OfficialFeedController, AdminManagementController],
  providers: [AdminGuard, AdminService, WorkflowService, OfficialFeedService, EvidenceIntakeService, AutoCheckService, AdminManagementService, AdminDiagnosticsService, ValidityRefreshService],
})
export class AdminModule {}
