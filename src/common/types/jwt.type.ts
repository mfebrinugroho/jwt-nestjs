export interface JwtPayload {
  iss: string;
  sub: string;
  jti: string;
  type: 'access' | 'refresh';
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  token: string;
  jti: string;
  expiresAt: number;
}
