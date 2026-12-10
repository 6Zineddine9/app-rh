import { Transform } from 'class-transformer';

/** Trims leading/trailing whitespace on string values. */
export const Trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

/** Trims and lowercases string values (for e-mail addresses). */
export const TrimLower = () =>
  Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
