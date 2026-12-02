import { Controller, Get, Logger, UseGuards } from "@nestjs/common";
import { AppService } from "./app.service";
import { JwtAuthGuard } from "./auth/jwt-auth.guard";
import { Roles } from "./auth/decorators/roles.decorator";
import { RolesGuard } from "./auth/guards/roles.guard";

@Controller()
export class AppController {
  private readonly logger = new Logger(AppController.name);

  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get("health")
  getHealth() {
    return this.appService.getHealth();
  }

  @Get("stats")
  getStats() {
    this.logger.log("Stats endpoint hit!");
    return this.appService.getPublicStats();
  }

  @Get("president/kpis")
  @Roles("PRESIDENT", "SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  getPresidentKpis() {
    return this.appService.getPresidentKpis();
  }
}
