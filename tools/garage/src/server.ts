import { ValibotJsonSchemaAdapter } from '@tmcp/adapter-valibot';
import { StdioTransport } from '@tmcp/transport-stdio';
import { McpServer } from 'tmcp';
import { Garage, type Result } from './state';
import { chaosSchema, runChaos } from './tools/chaos';
import { clusterSchema, runCluster } from './tools/cluster';
import { runSync, syncSchema } from './tools/sync';

export const INSTRUCTIONS = [
  'Ossuary garage: a simulated set of 2 to 8 devices that trade sync packets over a network you can break.',
  'Tools, each with an action enum:',
  '- cluster: create (replicas, seed, demo: visits | tally | none), reset, status, write (replica, collection, key, field, value), remove (replica, collection, key).',
  '- chaos: set (drop, duplicate, reorder, each 0 to 100), partition (a and b: lists of replica numbers), heal, status.',
  '- sync: exchange (from, to), settle (maxRounds, default 50), digest (replica), assert_converged.',
  'Standard scenario: cluster create with replicas 3 and demo visits; chaos partition a [2] and b [0, 1]; cluster write on replica 0 and on replica 2; chaos set drop 30 and duplicate 30; chaos heal; sync settle; sync assert_converged.',
  'Every answer is JSON with ok and message. Bad input returns ok false with the reason. Fix the input and try again.'
].join('\n');

const text = (r: Result) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(r) }],
  isError: !r.ok
});

/** Builds the server. Tests pass their own Garage so each test starts empty. */
export function createServer(garage: Garage = new Garage()) {
  const server = new McpServer(
    { name: 'ossuary-garage', version: '0.1.0', description: 'Sync simulator for Ossuary' },
    {
      adapter: new ValibotJsonSchemaAdapter(),
      capabilities: { tools: {} },
      instructions: INSTRUCTIONS
    }
  );
  server.tool(
    {
      name: 'cluster',
      description: 'Create, reset, inspect and edit the simulated devices.',
      schema: clusterSchema
    },
    async (input) => text(await runCluster(garage, input))
  );
  server.tool(
    {
      name: 'chaos',
      description: 'Set drop, duplicate and reorder, and cut or heal links between devices.',
      schema: chaosSchema
    },
    (input) => text(runChaos(garage, input))
  );
  server.tool(
    {
      name: 'sync',
      description: 'Exchange packets, settle, read digests and check convergence.',
      schema: syncSchema
    },
    async (input) => text(await runSync(garage, input))
  );
  return server;
}

if (import.meta.main) {
  new StdioTransport(createServer()).listen();
}
