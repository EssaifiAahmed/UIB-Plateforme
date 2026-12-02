import { Module, Global } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';

const queueImports = process.env.REDIS_HOST
  ? [
      BullModule.forRootAsync({
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => {
          const useTls = configService.get<string>('REDIS_TLS') === 'true';
          return {
            connection: {
              host: configService.get<string>('REDIS_HOST'),
              port: Number(configService.get<string>('REDIS_PORT') || (useTls ? 6380 : 6379)),
              password: configService.get<string>('REDIS_PASSWORD') || undefined,
              tls: useTls ? {} : undefined,
            },
          };
        },
      }),
    ]
  : [];

@Global()
@Module({
  imports: queueImports,
  exports: queueImports.length ? [BullModule] : [],
})
export class QueuesModule {}
