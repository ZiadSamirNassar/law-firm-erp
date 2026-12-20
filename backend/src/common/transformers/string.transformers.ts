import type { TransformFnParams } from 'class-transformer';

/** Trims strings; other values pass through. */
export const trim = ({ value }: TransformFnParams) =>
  typeof value === 'string' ? value.trim() : value;

/** Trims strings and converts empty strings to null (so "" never reaches UNIQUE columns). */
export const trimToNull = ({ value }: TransformFnParams) =>
  typeof value === 'string' ? value.trim() || null : value;