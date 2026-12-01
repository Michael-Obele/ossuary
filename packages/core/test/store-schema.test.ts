import { describe, expect, test } from 'bun:test';
import * as v from 'valibot';
import { MemoryStore } from '../src/store';
import { checkField, defineCollections, maxBytes } from '../src/schema';
import type { Op } from '../src/ops';

const op = (dev: string, seq: number): Op => ({
  dev,
  seq,
  wall: 1,
  counter: 0,
  c: 'patient',
  k: '0123456789ab',
  f: 'name',
  v: 'x'
});

describe('MemoryStore', () => {
  test('addOp is once-only and reads are sorted and copied', async () => {
    const s = new MemoryStore();
    expect(await s.addOp(op('bbbbbbbb', 2))).toBe(true);
    expect(await s.addOp({ ...op('bbbbbbbb', 2), v: 'other' })).toBe(false);
    await s.addOp(op('bbbbbbbb', 1));
    await s.addOp(op('aaaaaaaa', 1));
    expect((await s.getOp('bbbbbbbb', 2))?.v).toBe('x');
    expect((await s.opsForDevice('bbbbbbbb', 2)).map((o) => o.seq)).toEqual([2]);
    expect((await s.opsForDevice('bbbbbbbb', 1)).map((o) => o.seq)).toEqual([1, 2]);
    expect(await s.devices()).toEqual(['aaaaaaaa', 'bbbbbbbb']);
    expect(await s.opsForDevice('cccccccc', 1)).toEqual([]);
    const got = (await s.getOp('aaaaaaaa', 1))!;
    got.v = 'changed';
    expect((await s.getOp('aaaaaaaa', 1))?.v).toBe('x');
  });
  test('fields, meta, clearAll', async () => {
    const s = new MemoryStore();
    const entry = { stamp: { wall: 1, counter: 0, dev: 'aaaaaaaa' }, value: 'a' };
    await s.putField('patient', 'k', 'name', entry);
    await s.putField('visit', 'k', 'at', entry);
    expect(await s.getField('patient', 'k', 'name')).toEqual(entry);
    expect(await s.getField('patient', 'k', 'nope')).toBeUndefined();
    expect((await s.fieldsOf('patient')).map((r) => r.f)).toEqual(['name']);
    await s.putMeta('dirty', true);
    expect(await s.getMeta('dirty')).toBe(true);
    await s.clearAll();
    expect(await s.fieldsOf('patient')).toEqual([]);
    expect(await s.getMeta('dirty')).toBeUndefined();
    expect(await s.devices()).toEqual([]);
  });
});

describe('schema', () => {
  const cols = defineCollections({
    patient: { fields: { name: v.pipe(v.string(), maxBytes(5)) }, required: ['name'] },
    visit: { fields: { weightKg: v.number() }, immutable: true }
  });
  test('maxBytes counts UTF-8 bytes', () => {
    expect(v.safeParse(v.pipe(v.string(), maxBytes(4)), 'éé').success).toBe(true);
    expect(v.safeParse(v.pipe(v.string(), maxBytes(3)), 'éé').success).toBe(false);
  });
  test('checkField', () => {
    expect(checkField(cols, 'patient', 'name', 'Ada').ok).toBe(true);
    expect(checkField(cols, 'patient', 'name', 'Adaaaa').ok).toBe(false);
    expect(checkField(cols, 'patient', 'extra', 1).ok).toBe(true);
    expect(checkField(cols, 'other', 'x', 1).ok).toBe(true);
    expect(checkField(cols, 'constructor', 'x', 1).ok).toBe(true);
    expect(checkField(cols, 'patient', '$del', 'no').ok).toBe(false);
    expect(cols.visit.immutable).toBe(true);
    expect(cols.patient.required).toEqual(['name']);
  });
  test('bad definition throws', () => {
    expect(() => defineCollections({ a: { fields: {}, required: ['x'] } })).toThrow();
  });
});
