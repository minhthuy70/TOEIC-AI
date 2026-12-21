import { Module } from "@nestjs/common";

import { PrismaModule } from "../prisma/prisma.module";
import { GrammarController } from "./grammar.controller";
import { GrammarService } from "./grammar.service";
import { PointsModule } from "../points/points.module";
import { LevelsModule } from "../levels/levels.module";
import { ErrorTrackingModule } from "../error-tracking/error-tracking.module";
import { DashboardModule } from "../dashboard/dashboard.module";

@Module({
  imports: [PrismaModule, PointsModule, LevelsModule, ErrorTrackingModule, DashboardModule],
  controllers: [GrammarController],
  providers: [GrammarService],
})
export class GrammarModule {}