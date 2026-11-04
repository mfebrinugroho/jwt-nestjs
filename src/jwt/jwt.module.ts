import { Module } from '@nestjs/common';

import { JwtAccessTokenService } from '../common/services/jwt-access-token.service';
import { JwtRefreshTokenService } from '../common/services/jwt-refresh-token.service';
import { TokenBlacklistService } from '../common/services/token-blacklist.service';
import { ConfigModule } from '@nestjs/config';
import { JwtModule as NestJwtModule } from '@nestjs/jwt';

@Module({
  imports: [ConfigModule, NestJwtModule.register({})],
  providers: [
    JwtAccessTokenService,
    JwtRefreshTokenService,
    TokenBlacklistService,
  ],
  exports: [
    JwtAccessTokenService,
    JwtRefreshTokenService,
    TokenBlacklistService,
  ],
})
export class JwtModule {}
