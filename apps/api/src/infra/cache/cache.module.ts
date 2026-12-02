import { Module, Global } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { redisStore } from 'cache-manager-ioredis-yet';

@Global()
@Module({
  imports: [
    CacheModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const redisHost = configService.get<string>('REDIS_HOST');
        if (!redisHost) {
          return { ttl: 600 };
        }

        return {
          store: await redisStore({
            host: redisHost,
            port: Number(configService.get<string>('REDIS_PORT') || 6379),
            password: configService.get<string>('REDIS_PASSWORD') || undefined,
            tls: configService.get<string>('REDIS_TLS') === 'true' ? {} : undefined,
            ttl: 600,
          }),
        };
      },
    }),
  ],
  exports: [CacheModule],
})
export class AppCacheModule {}
