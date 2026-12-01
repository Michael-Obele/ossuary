import * as v from 'valibot';
import {
  errorText,
  fail,
  Garage,
  issueText,
  NO_CLUSTER,
  ok,
  type Result,
  replicaError
} from '../state';

const index = v.pipe(v.number(), v.integer(), v.minValue(0));
const percent = v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(100)));
const side = v.optional(v.pipe(v.array(index), v.minLength(1), v.maxLength(8)));

export const chaosSchema = v.object({
  action: v.picklist(
    ['set', 'partition', 'heal', 'status'],
    'action must be one of: set, partition, heal, status.'
  ),
  drop: percent,
  duplicate: percent,
  reorder: percent,
  a: side,
  b: side
});

/** Runs a chaos action on the network. Never throws. */
export function runChaos(garage: Garage, input: unknown): Result {
  const parsed = v.safeParse(chaosSchema, input);
  if (!parsed.success) return fail(issueText(parsed.issues));
  try {
    return act(garage, parsed.output);
  } catch (e) {
    return fail(errorText(e));
  }
}

function act(g: Garage, input: v.InferOutput<typeof chaosSchema>): Result {
  const c = g.cluster;
  if (!c) return fail(NO_CLUSTER);
  switch (input.action) {
    case 'set': {
      const chaos = {
        drop: input.drop ?? g.chaos.drop,
        duplicate: input.duplicate ?? g.chaos.duplicate,
        reorder: input.reorder ?? g.chaos.reorder
      };
      c.net.setChaos(chaos);
      g.chaos = chaos;
      return ok('Network chaos is set.', { chaos });
    }
    case 'partition': {
      const { a, b } = input;
      if (!a || !b) return fail('partition needs two lists of replica numbers, a and b.');
      for (const i of [...a, ...b]) {
        const bad = replicaError(c, i);
        if (bad) return fail(bad);
      }
      if (a.some((i) => b.includes(i))) {
        return fail('A replica cannot be on both sides of a cut.');
      }
      c.net.partition(
        a.map((i) => c.device(i)),
        b.map((i) => c.device(i))
      );
      g.cuts.push({ a, b });
      return ok(`Cut replicas [${a.join(', ')}] from [${b.join(', ')}].`, { cuts: g.cuts });
    }
    case 'heal':
      c.net.heal();
      g.cuts = [];
      return ok('Every cut is healed.');
    case 'status':
      return ok('Network status.', {
        chaos: g.chaos,
        cuts: g.cuts,
        stats: c.net.stats,
        inFlight: c.net.inFlight()
      });
  }
}
