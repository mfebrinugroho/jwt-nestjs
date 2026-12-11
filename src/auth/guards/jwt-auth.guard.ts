import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { Request } from 'express';
import { JwtAccessTokenService } from '../../common/services/jwt-access-token.service';
import { TokenBlacklistService } from '../../common/services/token-blacklist.service';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtPayload } from '../../common/types/jwt.type';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { IS_GUEST_ONLY } from '../decorators/guest-only.decorator';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtAccessTokenService: JwtAccessTokenService,
    private readonly tokenBlacklistService: TokenBlacklistService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const isGuestOnly = this.reflector.getAllAndOverride<boolean>(
      IS_GUEST_ONLY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest<Request>();
    const authorization = request.headers.authorization;

    if (isPublic && !isGuestOnly) {
      return true;
    }

    if (isGuestOnly && !authorization) {
      return true;
    }

    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Unauthenticated');
    }

    const accessToken = authorization.slice(7);

    let payload: JwtPayload;

    try {
      payload = await this.jwtAccessTokenService.decode(accessToken);
    } catch {
      throw new UnauthorizedException('Invalid access token');
    }

    if ((payload.type ?? null) !== 'access') {
      throw new UnauthorizedException('Invalid token type');
    }

    const isRevoked = await this.tokenBlacklistService.isRevoked(payload.jti);

    if (isRevoked) {
      throw new UnauthorizedException('Token has been revoked');
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: Number(payload.sub),
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    request.user = user;
    request.jwtPayload = payload;

    if (isGuestOnly) {
      throw new ForbiddenException('You are already authenticated');
    }

    return true;
  }
}
