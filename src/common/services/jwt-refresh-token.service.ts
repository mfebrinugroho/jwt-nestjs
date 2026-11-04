import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { User } from '../types/user.type';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { JwtPayload } from '../types/jwt.type';

@Injectable()
export class JwtRefreshTokenService {
  private readonly refreshSecret: string;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    this.refreshSecret =
      this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
  }

  async generate(user: User) {
    const refreshSecret = this.refreshSecret;

    const jti = randomUUID();
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = now + 7 * 24 * 60 * 60;

    const payload = {
      iss: this.configService.getOrThrow<string>('APP_URL'),
      sub: String(user.id),
      jti,
      type: 'refresh',
      iat: now,
      exp: expiresAt,
    };

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: refreshSecret,
    });

    return {
      token: refreshToken,
      jti: jti,
      expiresAt: expiresAt,
    };
  }

  async decode(token: string) {
    return this.jwtService.verifyAsync<JwtPayload>(token, {
      secret: this.refreshSecret,
    });
  }
}
