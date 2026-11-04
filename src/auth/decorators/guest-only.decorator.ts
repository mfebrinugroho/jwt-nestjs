import { SetMetadata } from '@nestjs/common';

export const GUEST_ONLY_KEY = 'guestOnly';

export const GuestOnly = () => SetMetadata(GUEST_ONLY_KEY, true);
