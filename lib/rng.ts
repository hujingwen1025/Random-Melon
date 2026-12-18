import { createHash } from 'node:crypto';
export const sha = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
export function mix(previous: string, entropy: string, input: string) {
  for (const value of [previous, entropy, input]) if (!/^[a-f0-9]{64}$/.test(value)) throw new Error('Invalid digest');
  return sha(Buffer.concat([previous, entropy, input].map(v => Buffer.from(v, 'hex'))));
}
const mask128 = (1n << 128n) - 1n;
const mask64 = (1n << 64n) - 1n;
const multiplier = 47026247687942121848144207491837523525n;
/** Reference pcg64: setseq XSL RR 128/64, output after advancing. */
export class PCG64 {
  private state = 0n;
  private increment: bigint;
  constructor(seed: string) {
    if (!/^[a-f0-9]{64}$/.test(seed)) throw new Error('Invalid seed');
    this.increment = ((BigInt('0x' + seed.slice(32)) << 1n) | 1n) & mask128;
    this.step();
    this.state = (this.state + BigInt('0x' + seed.slice(0,32))) & mask128;
    this.step();
  }
  private step() { this.state = (this.state * multiplier + this.increment) & mask128; }
  next() {
    this.step();
    const x = ((this.state >> 64n) ^ this.state) & mask64;
    const rotation = this.state >> 122n;
    return ((x >> rotation) | (x << ((-rotation) & 63n))) & mask64;
  }
  bounded(bound: number) {
    if (!Number.isSafeInteger(bound) || bound < 1) throw new Error('Invalid bound');
    const b = BigInt(bound), threshold = (1n << 64n) % b;
    let value: bigint;
    do { value = this.next(); } while (value < threshold);
    return Number(value % b);
  }
}
export type Draw = { kind: 'number'; min: number; max: number } | { kind: 'coin' } | { kind: 'dice'; count: number; sides: number } | { kind: 'choice'; choices: string[] };
export function draw(seed: string, config: Draw) {
  const rng = new PCG64(seed);
  switch(config.kind) {
    case 'number': return { value: config.min + rng.bounded(config.max - config.min + 1) };
    case 'coin': return { value: rng.bounded(2) === 0 ? 'Heads' : 'Tails' };
    case 'dice': { const rolls = Array.from({length:config.count}, () => 1 + rng.bounded(config.sides)); return { value: rolls.reduce((a,b)=>a+b,0), rolls }; }
    case 'choice': return { value: config.choices[rng.bounded(config.choices.length)] };
  }
}
