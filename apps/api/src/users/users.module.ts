import { Module } from "@nestjs/common";
import { UsersService } from "./users.service";

@Module({
  providers: [UsersService],
  exports: [UsersService], // Rendu disponible à l'extérieur (ex: AuthModule)
})
export class UsersModule {}
