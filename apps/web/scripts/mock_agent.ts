import { AgentLens } from '@agentlens/node';

async function main() {
  const lens = new AgentLens({ host: 'http://localhost:3000' });
  
  console.log('Starting mock run...');
  const run = lens.startRun('Mock-Researcher-Agent', { goal: 'Find the best coffee beans' });

  // Simulate thinking
  run.logState({ step: 'init', memory: 'Started research task' });
  await new Promise(r => setTimeout(r, 1000));

  // Simulate LLM trace
  run.logLLMTrace({
    model: 'gpt-4o',
    provider: 'openai',
    input: [{ role: 'user', content: 'What are the best coffee beans?' }],
    output: { text: 'I should search the web for recent awards.' },
    latencyMs: 1250,
    tokens: { input: 15, output: 10 },
    cost: 0.0003
  });
  await new Promise(r => setTimeout(r, 800));

  // Simulate tool call
  run.logTool({
    name: 'web_search',
    input: { query: 'best coffee beans 2026 awards' },
    output: { results: ['Panama Geisha won first place', 'Ethiopian Yirgacheffe is highly rated'] },
    latencyMs: 2100
  });
  await new Promise(r => setTimeout(r, 1200));

  // Simulate final LLM trace
  run.logLLMTrace({
    model: 'gpt-4o',
    provider: 'openai',
    input: [{ role: 'user', content: 'Based on search, summarize.' }],
    output: { text: 'The Panama Geisha and Ethiopian Yirgacheffe are the top rated beans this year.' },
    latencyMs: 1800,
    tokens: { input: 120, output: 30 },
    cost: 0.0015
  });

  run.logState({ step: 'done', memory: 'Finished research task' });
  console.log('Mock run complete!');
}

main();
