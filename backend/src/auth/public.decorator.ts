import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Marks a route that does not require a token (for example the login). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
