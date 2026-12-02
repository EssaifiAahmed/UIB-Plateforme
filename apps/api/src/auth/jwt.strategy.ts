import { ExtractJwt, Strategy } from "passport-jwt";
import { PassportStrategy } from "@nestjs/passport";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    const jwtSecret = configService.get<string>("JWT_SECRET");
    if (!jwtSecret) {
      throw new Error("JWT_SECRET environment variable is not set. Application cannot start.");
    }

    super({
      // Extrait le token du header d'autorisation (Bearer Token)
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      // Récupère le secret depuis .env.development via ConfigService
      secretOrKey: jwtSecret,
    });
  }

  // Cette méthode est appelée automatiquement si le token est valide.
  // Ce qu'elle retourne sera injecté dans la requête (req.user)
  validate(payload: any) {
    return {
      userId: payload.sub,
      compte_id: payload.compte_id,
      personne_id: payload.personne_id,
      email: payload.email,
      nom: payload.nom,
      prenom: payload.prenom,
      telephone: payload.telephone,
      roles: payload.roles || [],
      role_principal: payload.role_principal,
      status: payload.status,
      sub: payload.sub,
      ecole_id: payload.ecole_id,
      campus_id: payload.campus_id,
      prof_id: payload.prof_id,
    };
  }
}
