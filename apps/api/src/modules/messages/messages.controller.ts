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
import { MessagesService } from "./messages.service";
import { CreateMessageDto } from "./dto/create-message.dto";
import { UpdateMessageDto } from "./dto/update-message.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { CurrentUser } from "../../auth/decorators/current-user.decorator";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Messages Internes")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("messages")
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) { }

  @Post()
  @ApiOperation({ summary: "Envoyer un message à un autre utilisateur" })
  @ApiResponse({ status: 201, description: "Message envoyé." })
  create(@Body() dto: CreateMessageDto) {
    // In a real scenario, you'd force dto.expediteur_id = req.user.id
    return this.messagesService.create(dto);
  }

  @Get("all")
  @ApiOperation({ summary: "Lister tous les messages (Admin uniquement)" })
  @ApiResponse({ status: 200, description: "Liste globale des messages." })
  @Roles("SUPER_ADMIN")
  @UseGuards(RolesGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.messagesService.findAll(query.page, query.limit);
  }

  @Get("boite-reception")
  @ApiOperation({ summary: "Obtenir la boîte de réception de l'utilisateur connecté" })
  @ApiResponse({ status: 200, description: "Messages reçus." })
  findInbox(@CurrentUser() user: any) {
    return this.messagesService.findByDestinataire(user.id);
  }

  @Get("elements-envoyes")
  @ApiOperation({ summary: "Obtenir les messages envoyés par l'utilisateur connecté" })
  @ApiResponse({ status: 200, description: "Messages envoyés." })
  findSent(@CurrentUser() user: any) {
    return this.messagesService.findByExpediteur(user.id);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un message par ID" })
  @ApiResponse({ status: 200, description: "Message trouvé." })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.messagesService.findOne(id);
  }

  @Patch(":id/marquer-lu")
  @ApiOperation({ summary: "Marquer un message comme lu" })
  @ApiResponse({ status: 200, description: "Message marqué comme lu." })
  markAsRead(@Param("id", ParseIntPipe) id: number) {
    return this.messagesService.markAsRead(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Modifier un message (Admin)" })
  @ApiResponse({ status: 200, description: "Message mis à jour." })
  @Roles("SUPER_ADMIN")
  @UseGuards(RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateMessageDto,
  ) {
    return this.messagesService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un message (Admin)" })
  @ApiResponse({ status: 200, description: "Message supprimé." })
  @Roles("SUPER_ADMIN")
  @UseGuards(RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.messagesService.remove(id);
  }
}
