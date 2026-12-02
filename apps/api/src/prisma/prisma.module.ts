import { Global, Module } from "@nestjs/common";
import { PrismaService } from "./prisma.service";

/**
 * The @Global() decorator allows the PrismaModule to be globally available.
 * Once imported in the root AppModule, you won't need to import PrismaModule
 * in other feature modules to use the PrismaService.
 */
@Global()
@Module({
  providers: [PrismaService], // Provide PrismaService so it can be injected
  exports: [PrismaService], // Export PrismaService so other modules can use it
})
export class PrismaModule {}
