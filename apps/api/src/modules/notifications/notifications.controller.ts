import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { NotificationsService } from "./notifications.service";
import { CreateNotificationDto } from "./dto/create-notification.dto";
import { UpdateNotificationDto } from "./dto/update-notification.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";
import { CurrentUser } from "../../auth/decorators/current-user.decorator";

@ApiTags("Notifications")
@ApiBearerAuth()
@Controller("notifications")
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  private getPersonneId(user: any) {
    return Number(user?.personne_id || user?.sub || user?.userId || user?.id || 0);
  }

  @Post()
  @ApiOperation({ summary: "Envoyer une notification (Admin/Staff)" })
  @ApiResponse({ status: 201, description: "Notification envoyée." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE", "AGENT_SCOLARITE", "AGENT_FINANCE", "AGENT_RH", "PROFESSEUR")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateNotificationDto, @CurrentUser() user: any) {
    const roles = Array.isArray(user?.roles) ? user.roles : [];
    const scopedDto = { ...dto };

    if (roles.includes("AGENT_SCOLARITE")) {
      scopedDto.ecole_id = user?.ecole_id || dto.ecole_id;
      scopedDto.campus_id = user?.campus_id || dto.campus_id;
    }

    return this.notificationsService.create(scopedDto);
  }

  @Get("all")
  @ApiOperation({ summary: "Lister toutes les notifications (Admin - paginé)" })
  @ApiResponse({ status: 200, description: "Liste globale des notifications." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  findAll(@Query() query: PaginationQueryDto, @CurrentUser() user: any) {
    const roles = Array.isArray(user?.roles) ? user.roles : [];
    const isScolarite = roles.includes("AGENT_SCOLARITE");

    return this.notificationsService.findAll(query.page, query.limit, {
      ecoleId: isScolarite ? user?.ecole_id : query.ecoleId,
      campusId: isScolarite ? user?.campus_id || query.campusId : query.campusId,
      filiereId: query.filiereId,
      etudiantId: query.etudiantId,
      groupeId: query.groupeId,
    });
  }

  @Get("mes-notifications")
  @ApiOperation({ summary: "Obtenir les notifications de l'utilisateur connecté" })
  @ApiResponse({ status: 200, description: "Historique des notifications." })
  @UseGuards(JwtAuthGuard)
  findMyNotifications(@CurrentUser() user: any) {
    return this.notificationsService.findByDestinataire(this.getPersonneId(user));
  }

  @Get("mes-notifications/non-lues")
  @ApiOperation({ summary: "Obtenir les notifications non lues de l'utilisateur connecté" })
  @ApiResponse({ status: 200, description: "Notifications non lues." })
  @UseGuards(JwtAuthGuard)
  findMyUnreadNotifications(@CurrentUser() user: any) {
    return this.notificationsService.findUnreadByDestinataire(this.getPersonneId(user));
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une notification par ID" })
  @ApiResponse({ status: 200, description: "Notification trouvée." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.notificationsService.findOne(id);
  }

  @Patch(":id/marquer-lue")
  @ApiOperation({ summary: "Marquer une notification comme lue" })
  @ApiResponse({ status: 200, description: "Notification marquée comme lue." })
  @UseGuards(JwtAuthGuard)
  markAsRead(@Param("id", ParseIntPipe) id: number, @CurrentUser() user: any) {
    return this.notificationsService.markAsReadForDestinataire(id, this.getPersonneId(user));
  }

  @Patch(":id")
  @ApiOperation({ summary: "Modifier une notification (Admin)" })
  @ApiResponse({ status: 200, description: "Notification mise à jour." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateNotificationDto,
  ) {
    return this.notificationsService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une notification (Admin)" })
  @ApiResponse({ status: 200, description: "Notification supprimée." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.notificationsService.remove(id);
  }
}
