import { randomUUID } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

if (process.argv.at(-1) !== 'acp' || process.argv.includes('--acp')) process.exit(1);
const send = (message) =>
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
let sessionId, bridge, pending;
let callId = 0;
async function invoke(name, args) {
  const response = await fetch(bridge.url, {
    method: 'POST',
    headers: {
      ...Object.fromEntries(bridge.headers.map((h) => [h.name, h.value])),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: ++callId,
      method: 'tools/call',
      params: { name, arguments: args },
    }),
  });
  return (await response.json()).result;
}
let model = 'native/default';
const models = ['native/other', 'native/default'].map((modelId) => ({ modelId, name: modelId }));
const log = (method) => {
  if (process.env.MOCK_MIMO_LOG) appendFileSync(process.env.MOCK_MIMO_LOG, method + '\n');
};
function stream(text) {
  send({
    method: 'session/update',
    params: {
      sessionId,
      update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text } },
    },
  });
}
function finish(id, text) {
  stream(text);
  send({ id, result: { stopReason: 'end_turn' } });
}
createInterface({ input: process.stdin }).on('line', async (line) => {
  const { id, method, params, result } = JSON.parse(line);
  const reply = (result) => send({ id, result });
  const fail = (code, message) => send({ id, error: { code, message } });
  if (method) log(method);
  switch (method) {
    case 'initialize':
      return reply({
        protocolVersion: 1,
        agentInfo: { name: 'MiMoCode', version: '0.1.15' },
        agentCapabilities: {
          loadSession: true,
          sessionCapabilities: { resume: {} },
          mcpCapabilities: { http: true },
          promptCapabilities: { image: true, embeddedContext: true },
        },
      });
    case 'session/new':
    case 'session/load':
      if (process.env.MOCK_MIMO_AUTH === 'new') return fail(-32000, 'private-provider-error');
      sessionId = process.env.MOCK_MIMO_MISMATCH
        ? randomUUID()
        : (params.sessionId ?? randomUUID());
      bridge = params.mcpServers[0];
      return reply({
        sessionId,
        models: { currentModelId: model, availableModels: models },
        modes: { currentModeId: 'plan', availableModes: [{ id: 'plan', name: 'Plan' }] },
      });
    case 'session/set_model':
      if (!models.some((m) => m.modelId === params.modelId)) return fail(-32602, 'bad model');
      model = params.modelId;
      return reply({});
    case 'session/prompt': {
      if (params.sessionId !== sessionId) return fail(-32602, 'invalid session');
      const input = params.prompt.at(-1).text;
      if (input === 'auth') return fail(-32000, 'private-provider-error');
      if (input === 'disconnect') process.exit(1);
      if (input === 'wait') {
        pending = id;
        return stream('partial');
      }
      if (input === 'native') {
        pending = id;
        return send({
          id: 'approve',
          method: 'session/request_permission',
          params: {
            sessionId,
            toolCall: { toolCallId: 'shell', kind: 'execute', title: 'bash' },
            options: [
              { kind: 'allow_once', optionId: 'once' },
              { kind: 'reject_once', optionId: 'reject' },
            ],
          },
        });
      }
      if (input === 'tool') {
        const result = await invoke('increment', {});
        return finish(id, result.isError ? 'denied' : 'executed');
      }
      const goal = params.prompt
        .map((part) => part.text)
        .join('\n')
        .match(/MIMO_GOAL (\{[^\n]+?\})/);
      if (goal) {
        const { goalId, revision } = JSON.parse(goal[1]);
        const progress = await invoke('goals_publish_progress', {
          goalId,
          kind: 'update',
          summary: 'The fixture finished the review.',
        });
        if (progress.isError) return finish(id, progress.content[0].text);
        const edit = await invoke('goals_edit', {
          goalId,
          expectedRevision: revision,
          patch: { state: 'achieved' },
        });
        if (edit.isError) return finish(id, edit.content[0].text);
        await invoke('request_output', {
          reason: 'direct_reply',
          content: { type: 'text', text: 'Review complete' },
        });
        return finish(id, 'Review complete');
      }
      return finish(
        id,
        JSON.stringify({ model, sessionId, types: params.prompt.map((b) => b.type) }),
      );
    }
    case 'session/cancel':
      return send({ id: pending, result: { stopReason: 'cancelled' } });
    case 'session/close':
      return reply({});
    default:
      if (id === 'approve') return finish(pending, result.outcome.optionId);
      if (id !== undefined) return fail(-32601, 'not supported');
  }
});
