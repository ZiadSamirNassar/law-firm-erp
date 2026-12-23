/**
 * Wraps the type of a single-model association. The project is ESM, and without this wrapper the
 * emitted `design:type` metadata reads the imported class and can fail on circular imports.
 */
export type Relation<T> = T;
