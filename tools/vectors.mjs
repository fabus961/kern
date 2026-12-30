// Transcribed from BYTECODE.md. Never manufacture loader fixtures with the encoder.
const hex = s => Uint8Array.from(Buffer.from(s.replace(/\s/g, ''), 'hex'));
export const round = hex('4b45524e01 c7 c0 c1c2817800 c0 c0 c0 c1c381720a00 c1c2817901');
export const ledger = hex(`
  4b45524e01 c7 c101 c0
  c1 c4 8173 00 0a 03
  c1 c3 8161 00 c2 8464617461 00
  c1 c4 8166 c2 c2817000 c2817100 c1 c48172010001 02
  c2 c5 8162 1a 00 00 01 c4 816e 00 02 f400
  c1 c2 8179 02`);
