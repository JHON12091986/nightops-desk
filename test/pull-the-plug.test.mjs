import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs/promises';
import path from 'node:path';
import { loadWorkflowState, saveWorkflowState, resetWorkflowState } from '../src/workflow-state.mjs';
import { runTriageAgent } from '../src/agents.mjs';
import { runNightOpsWorkflow } from '../src/orchestrator.mjs';

test('Pull-the-plug crash and resume test', async () => {
  await resetWorkflowState();

  // 1. Simulate partial execution: run triage agent and persist state, then simulate crash before fixer
  const triageResult = await runTriageAgent();
  const state = await loadWorkflowState();
  state.incidents = triageResult.findings;
  state.completedSteps = ['triage'];
  state.step = 'triage';
  await saveWorkflowState(state);

  // 2. Inspect state and runs to verify crash happened mid-run
  const midRunState = await loadWorkflowState();
  assert.strictEqual(midRunState.step, 'triage');
  assert.deepStrictEqual(midRunState.completedSteps, ['triage']);
  assert.ok(midRunState.incidents.length > 0, 'Incidents from triage should be persisted');

  // 3. Restart workflow (resume)
  const finalState = await runNightOpsWorkflow();
  assert.ok(finalState.completedSteps.includes('triage'));
  assert.ok(finalState.completedSteps.includes('fixer'));
  assert.ok(finalState.completedSteps.includes('report'));

  // 4. Check Morning Report UTF-8 encoding (ensuring emojis and headers render cleanly)
  const reportPath = path.resolve('morning-report.md');
  const reportContent = await fs.readFile(reportPath, 'utf8');
  assert.ok(reportContent.includes('# NightOps Desk Morning Report'), 'Report should have correct markdown header');
  assert.ok(reportContent.includes('🛠️ Successfully Fixed & Verified'), 'Report should render emoji headings cleanly in UTF-8');

  await resetWorkflowState();
});
