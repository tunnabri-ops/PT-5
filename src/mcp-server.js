#!/usr/bin/env node
'use strict';
/* PT-5 MCP stdio server — lets coding agents create/configure a web pet.
   Newline-delimited JSON-RPC 2.0, zero dependencies. */
const readline = require('readline');
const core = require('./pet-core.js');

const TOOLS = [
  { name: 'pt5_snippet', description: 'Generate the one-line embed snippet for a PT-5 web pet.',
    inputSchema: { type: 'object', properties: {
      name: { type: 'string' }, personality: { type: 'string', enum: ['cheerful', 'calm', 'snarky'] },
      color: { type: 'string', enum: ['mint', 'peach', 'sky', 'grape', 'rose'] },
      position: { type: 'string', enum: ['bottom-right', 'bottom-left'] },
      roam: { type: 'boolean' }, src: { type: 'string' } } } },
  { name: 'pt5_validate', description: 'Validate a PT-5 pet config object.',
    inputSchema: { type: 'object', properties: { config: { type: 'object' } }, required: ['config'] } },
  { name: 'pt5_simulate', description: 'Simulate a daily care routine and return the pet summary.',
    inputSchema: { type: 'object', properties: {
      name: { type: 'string' }, personality: { type: 'string' }, color: { type: 'string' },
      days: { type: 'number' } } } },
  { name: 'pt5_line', description: 'Get a speech line for a mood/action kind.',
    inputSchema: { type: 'object', properties: {
      personality: { type: 'string', enum: ['cheerful', 'calm', 'snarky'] },
      kind: { type: 'string' }, seed: { type: 'number' } } } },
];

function callTool(name, a = {}) {
  if (name === 'pt5_snippet') {
    const { src, ...cfg } = a;
    return core.embedSnippet(cfg, src);
  }
  if (name === 'pt5_validate') {
    const errors = core.validateConfig(a.config || {});
    return errors.length ? 'invalid: ' + errors.join('; ') : 'valid';
  }
  if (name === 'pt5_simulate') {
    const { days, ...cfg } = a;
    return JSON.stringify(core.simulate(cfg, days || 7), null, 2);
  }
  if (name === 'pt5_line') {
    const pet = core.createPet({ personality: a.personality });
    return core.lineFor(pet, a.kind || 'idle', a.seed);
  }
  throw new Error('unknown tool: ' + name);
}

const rl = readline.createInterface({ input: process.stdin });
rl.on('line', (line) => {
  if (!line.trim()) return;
  let msg;
  try { msg = JSON.parse(line); } catch { return; }
  const reply = (result) => process.stdout.write(
    JSON.stringify({ jsonrpc: '2.0', id: msg.id ?? null, result }) + '\n');
  const fail = (code, message) => process.stdout.write(
    JSON.stringify({ jsonrpc: '2.0', id: msg.id ?? null, error: { code, message } }) + '\n');
  try {
    if (msg.method === 'initialize') {
      reply({ protocolVersion: '2024-11-05', capabilities: { tools: {} },
              serverInfo: { name: 'pt5', version: '1.0.0' } });
    } else if (msg.method === 'tools/list') {
      reply({ tools: TOOLS });
    } else if (msg.method === 'tools/call') {
      const text = callTool(msg.params.name, msg.params.arguments || {});
      reply({ content: [{ type: 'text', text }] });
    } else if (msg.method === 'ping') {
      reply({});
    } else if (msg.id !== undefined) {
      fail(-32601, 'method not found: ' + msg.method);
    }
  } catch (err) {
    if (msg.method === 'tools/call') {
      reply({ content: [{ type: 'text', text: 'error: ' + err.message }], isError: true });
    } else fail(-32603, err.message);
  }
});
