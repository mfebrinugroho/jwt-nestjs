import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { User } from '../types/user.type';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { JwtPayload } from '../types/jwt.type';

@Injectable()
export class JwtAccessTokenService {
  private readonly accessSecret: string;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    this.accessSecret =
      this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
  }

  async generate(user: User) {
    const accessSecret = this.accessSecret;

    const jti = randomUUID();
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = now + 15 * 60;

    const payload = {
      iss: this.configService.getOrThrow<string>('APP_URL'),
      sub: String(user.id),
      jti,
      type: 'access',
      iat: now,
      exp: expiresAt,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: accessSecret,
    });

    return accessToken;
  }

  async decode(token: string) {
    return this.jwtService.verifyAsync<JwtPayload>(token, {
      secret: this.accessSecret,
    });
  }
}
