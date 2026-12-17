import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs/promises';
import path from 'node:path';
import { loadWorkflowState, saveWorkflowState, resetWorkflowState } from '../src/workflow-state.mjs';
import { runNightOpsWorkflow } from '../src/orchestrator.mjs';

test('Workflow state persistence and crash recovery simulation', async () => {
  await resetWorkflowState();

  // Load initial state
  const state = await loadWorkflowState();
  assert.strictEqual(state.step, 'initialized');
  assert.deepStrictEqual(state.completedSteps, []);

  // Simulate completing triage step
  state.completedSteps.push('triage');
  state.step = 'triage';
  await saveWorkflowState(state);

  // Reload state to verify persistence ('pull-the-plug' test)
  const reloadedState = await loadWorkflowState();
  assert.strictEqual(reloadedState.step, 'triage');
  assert.ok(reloadedState.completedSteps.includes('triage'));

  await resetWorkflowState();
});

test('NightOps workflow execution end-to-end', async () => {
  await resetWorkflowState();

  const finalState = await runNightOpsWorkflow();
  assert.ok(finalState.completedSteps.includes('triage'));
  assert.ok(finalState.completedSteps.includes('fixer'));
  assert.ok(finalState.completedSteps.includes('report'));

  // Verify morning report file exists
  const reportExists = await fs.stat(path.resolve('morning-report.md'))
    .then(() => true)
    .catch(() => false);
  assert.ok(reportExists, 'Morning report markdown file should be generated');

  await resetWorkflowState();
});
