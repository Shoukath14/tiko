/**
 * Generates a random RFC 4122 v4 UUID.
 */
export function newId(): string {
  return crypto.randomUUID();
}

function hash32(input: string, seed: number): number {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
  }
  return h >>> 0;
}

function toHex32(n: number): string {
  return (n >>> 0).toString(16).padStart(8, '0');
}

/**
 * Generates a deterministic RFC 4122-formatted UUID from a template key
 * so starter records get identical IDs across devices without coordination.
 */
export function deterministicId(key: string): string {
  const p1 = hash32(`tiko:1:${key}`, 0x811c9dc5);
  const p2 = hash32(`tiko:2:${key}`, 0x9e3779b9);
  const p3 = hash32(`tiko:3:${key}`, 0x85ebca6b);
  const p4 = hash32(`tiko:4:${key}`, 0xc2b2ae35);

  const hex1 = toHex32(p1);
  const hex2 = toHex32(p2);
  const hex3 = toHex32(p3);
  const hex4 = toHex32(p4);

  // Set version 4 and variant 8 bits for valid UUID format
  const part1 = hex1;
  const part2 = hex2.slice(0, 4);
  const part3 = `4${hex2.slice(5, 8)}`;
  const variantNibble = ((parseInt(hex3.slice(0, 1), 16) & 0x3) | 0x8).toString(16);
  const part4 = `${variantNibble}${hex3.slice(1, 4)}`;
  const part5 = `${hex3.slice(4, 8)}${hex4}`;

  return `${part1}-${part2}-${part3}-${part4}-${part5}`;
}
