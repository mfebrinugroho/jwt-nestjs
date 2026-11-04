import { User } from './user.type';
import { JwtPayload } from './jwt.type';

declare global {
  namespace Express {
    interface Request {
      user?: User;
      jwtPayload?: JwtPayload;
    }
  }
}

export {};
