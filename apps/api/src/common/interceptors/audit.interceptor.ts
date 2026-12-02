import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from "@nestjs/common";
import { Observable, from } from "rxjs";
import { mergeMap, map } from "rxjs/operators";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const { method, url, ip, user, body, params } = req;

    // We only audit mutations
    if (["GET", "OPTIONS", "HEAD"].includes(method)) {
      return next.handle();
    }

    return next.handle().pipe(
      mergeMap((resData) => {
        // Execute audit logic asynchronously
        const logPromise = (async () => {
          try {
            const compte_id = user?.id_compte || null;
            const action = method;
            
            // Basic heuristic for entity name
            const segments = url.split("?")[0].split("/").filter(Boolean);
            const entite = segments[segments.length - 1] || "unknown";
            
            let entite_id = null;
            if (params?.id) {
              entite_id = parseInt(params.id, 10);
            } else if (resData?.id) {
              entite_id = resData.id;
            } else if (resData?.id_etudiant) {
               entite_id = resData.id_etudiant;
            }

            const payloadStr = body ? JSON.stringify(body) : null;

            await this.prisma.auditLog.create({
              data: {
                compte_id,
                action,
                entite,
                entite_id: isNaN(entite_id) ? null : entite_id,
                nouvelle_valeur: payloadStr,
                adresse_ip: ip,
              },
            });
          } catch (error) {
            this.logger.error(`Erreur AuditLog: ${error.message}`);
          }
        })();

        // Continue the stream with original data after starting the log promise
        return from(logPromise).pipe(map(() => resData));
      }),
    );
  }
}
