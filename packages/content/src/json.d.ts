// CONT-61: a built pack file is read as data of an unknown shape; the pack opener checks it.
declare module '*.json' {
  const file: unknown;
  export default file;
}
