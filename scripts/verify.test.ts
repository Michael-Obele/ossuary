import { expect, test, describe } from 'bun:test';
import * as fc from 'fast-check';
import { exitCodeFor, formatTable, type StepResult } from './verify';

// The aggregation is pure and spawns nothing, so the run count is not capped.
const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? requested : 100;

const stepArbitrary = fc.record({
  step: fc.string(),
  result: fc.constantFrom('pass', 'fail', 'skip'),
  seconds: fc.double({ min: 0, max: 100000, noNaN: true })
});

describe('Property 2: Verify aggregation', () => {
  test("Property 2: Verify's exit code is the aggregation of its own step results", () => {
    fc.assert(
      fc.property(fc.array(stepArbitrary), (results: StepResult[]) => {
        const anyFail = results.some((r) => r.result === 'fail');
        expect(exitCodeFor(results)).toBe(anyFail ? 1 : 0);
        expect(typeof formatTable(results)).toBe('string');
      }),
      { numRuns: RUNS }
    );
  });
});

describe('verify aggregation examples', () => {
  test('an empty run and a run with only skips exit 0', () => {
    expect(exitCodeFor([])).toBe(0);
    expect(exitCodeFor([{ step: 'e2e', result: 'skip', seconds: 0 }])).toBe(0);
  });

  test('one failed step makes the run exit 1 and the table names the step', () => {
    const results: StepResult[] = [
      { step: 'format', result: 'fail', seconds: 1.2 },
      { step: 'lint', result: 'pass', seconds: 3.456 }
    ];
    expect(exitCodeFor(results)).toBe(1);
    const table = formatTable(results);
    expect(table).toContain('format');
    expect(table).toContain('1.20');
    expect(table).toContain('3.46');
  });
});
