export type Nullable<T> = T | null;
export type Optional<T> = T | undefined;
export type Readonly<T> = {
  readonly [P in keyof T]: T[P];
};

