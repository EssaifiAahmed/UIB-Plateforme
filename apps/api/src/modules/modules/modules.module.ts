import { Module } from "@nestjs/common";
import { ModulesService } from "./modules.service";
import { ModulesController } from "./modules.controller";
import { ModuleAbsenceLimitsController } from "./module-absence-limits.controller";

@Module({
  controllers: [ModulesController, ModuleAbsenceLimitsController],
  providers: [ModulesService],
  exports: [ModulesService],
})
export class ModulesModule {}
