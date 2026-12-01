import { resolve } from 'node:path';

// The garage server must answer tools/list within 2 seconds of start (Requirement 3.7).
export const SERVER = resolve(import.meta.dir, '../tools/garage/src/server.ts');
export const EXPECTED = ['cluster', 'chaos', 'sync'];
export const LIMIT_MS = 2000;

export interface CheckResult {
  ok: boolean;
  tools: string[];
  ms: number;
  problems: string[];
}

/** Starts the server, sends initialize and tools/list over stdio, and checks the answer. */
export async function checkList(serverPath = SERVER, limitMs = LIMIT_MS): Promise<CheckResult> {
  const started = performance.now();
  const deadline = started + limitMs;
  const proc = Bun.spawn(['bun', serverPath], { stdin: 'pipe', stdout: 'pipe', stderr: 'inherit' });
  const send = (msg: object) => {
    void proc.stdin.write(`${JSON.stringify(msg)}\n`);
    void proc.stdin.flush();
  };
  const lines = readLines(proc.stdout, deadline);
  try {
    send({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'check-list', version: '0.0.0' }
      }
    });
    if (!(await waitFor(lines, 1))) return fail(started, 'No answer to initialize.');
    send({ jsonrpc: '2.0', method: 'notifications/initialized' });
    send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
    const answer = await waitFor(lines, 2);
    const ms = Math.round(performance.now() - started);
    if (!answer) return fail(started, `No tools/list answer within ${limitMs} ms.`);
    const tools = answer.result?.tools ?? [];
    const names = tools.map((t) => t.name);
    const problems: string[] = [];
    if (names.length !== EXPECTED.length) {
      problems.push(`Expected ${EXPECTED.length} tools, got ${names.length}.`);
    }
    for (const want of EXPECTED) {
      const tool = tools.find((t) => t.name === want);
      if (!tool) problems.push(`Missing tool ${want}.`);
      else if (!tool.inputSchema?.properties?.action?.enum) {
        problems.push(`Tool ${want} has no action enum.`);
      }
    }
    return { ok: problems.length === 0 && ms <= limitMs, tools: names, ms, problems };
  } finally {
    void lines.return(undefined);
    proc.kill();
  }
}

function fail(started: number, problem: string): CheckResult {
  return { ok: false, tools: [], ms: Math.round(performance.now() - started), problems: [problem] };
}

interface Tool {
  name: string;
  inputSchema?: { properties?: Record<string, { enum?: unknown[] }> };
}

interface Msg {
  id?: number;
  result?: { tools?: Tool[] };
}

/** Reads the next JSON-RPC answer with the given id, or undefined at the deadline. */
async function waitFor(lines: AsyncGenerator<string>, id: number): Promise<Msg | undefined> {
  for (;;) {
    const next = await lines.next();
    if (next.done) return undefined;
    const msg = JSON.parse(next.value) as Msg;
    if (msg.id === id) return msg;
  }
}

async function* readLines(stream: ReadableStream<Uint8Array>, deadline: number) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  for (;;) {
    const left = deadline - performance.now();
    if (left <= 0) return;
    const chunk = await withTimeout(reader.read(), left);
    if (!chunk || chunk.done) return;
    buf += decoder.decode(chunk.value, { stream: true });
    let nl = buf.indexOf('\n');
    while (nl >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line) yield line;
      nl = buf.indexOf('\n');
    }
  }
}

/** Resolves to undefined when the time runs out first. */
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<undefined>((res) => {
    timer = setTimeout(() => res(undefined), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

if (import.meta.main) {
  const result = await checkList();
  const line = `tools: ${result.tools.join(', ') || 'none'} (${result.tools.length}) in ${result.ms} ms`;
  if (result.ok) {
    console.log(`check-list ok: ${line}`);
  } else {
    console.error(`check-list failed: ${line}`);
    for (const p of result.problems) console.error(`- ${p}`);
    process.exitCode = 1;
  }
}
