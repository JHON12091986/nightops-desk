import fs from 'node:fs/promises';
import path from 'node:path';

const STATE_DIR = path.resolve('state');
const STATE_FILE = path.join(STATE_DIR, 'workflow-state.json');

export async function loadWorkflowState() {
  try {
    const data = await fs.readFile(STATE_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return {
        step: 'initialized',
        completedSteps: [],
        incidents: [],
        fixes: [],
        failures: [],
        pendingApproval: [],
        updatedAt: new Date().toISOString()
      };
    }
    throw err;
  }
}

export async function saveWorkflowState(state) {
  await fs.mkdir(STATE_DIR, { recursive: true });
  state.updatedAt = new Date().toISOString();
  await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

export async function recordStepCompletion(state, stepName, extraData = {}) {
  if (!state.completedSteps.includes(stepName)) {
    state.completedSteps.push(stepName);
  }
  state.step = stepName;
  Object.assign(state, extraData);
  await saveWorkflowState(state);
}

export async function resetWorkflowState() {
  try {
    await fs.unlink(STATE_FILE);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}
