import fs from 'node:fs/promises';
import path from 'node:path';
import { loadWorkflowState, saveWorkflowState, recordStepCompletion } from './workflow-state.mjs';
import { runTriageAgent, runFixerAgent } from './agents.mjs';

export async function runNightOpsWorkflow() {
  const state = await loadWorkflowState();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const runsDir = path.resolve('runs');
  await fs.mkdir(runsDir, { recursive: true });
  const logFilePath = path.join(runsDir, `run-${timestamp}.log`);

  const logMessage = async (msg) => {
    const line = `[${new Date().toISOString()}] ${msg}\n`;
    process.stdout.write(line);
    await fs.appendFile(logFilePath, line, 'utf8');
  };

  await logMessage('Starting NightOps Desk execution workflow...');

  // Step 1: Triage
  if (!state.completedSteps.includes('triage')) {
    await logMessage('Step 1: Running Triage/Watcher agent...');
    const triageResult = await runTriageAgent();
    state.incidents = triageResult.findings;
    await recordStepCompletion(state, 'triage', { incidents: state.incidents });
    await logMessage(`Triage completed. Found ${state.incidents.length} items.`);
  } else {
    await logMessage('Step 1: Triage already completed (resumed from state). Skipping.');
  }

  // Step 2: Fixer
  if (!state.completedSteps.includes('fixer')) {
    await logMessage('Step 2: Running Fixer agent...');
    const fixerResult = await runFixerAgent(state.incidents);
    state.fixes = fixerResult.fixed;
    state.failures = fixerResult.failed;
    state.pendingApproval = fixerResult.pendingApproval;
    await recordStepCompletion(state, 'fixer', {
      fixes: state.fixes,
      failures: state.failures,
      pendingApproval: state.pendingApproval
    });
    await logMessage(`Fixer completed. Fixed: ${state.fixes.length}, Failed: ${state.failures.length}, Pending Approval: ${state.pendingApproval.length}`);
  } else {
    await logMessage('Step 2: Fixer already completed (resumed from state). Skipping.');
  }

  // Step 3: Morning Report Generation
  if (!state.completedSteps.includes('report')) {
    await logMessage('Step 3: Generating Morning Report...');
    const reportContent = `# NightOps Desk Morning Report
Generated: ${new Date().toUTCString()}

## Summary
- **Total Incidents Analyzed**: ${state.incidents.length}
- **Successfully Fixed & Verified**: ${state.fixes.length}
- **Failed / Unresolved**: ${state.failures.length}
- **Requires Human Approval**: ${state.pendingApproval.length}

---

## 🛠️ Successfully Fixed & Verified
${state.fixes.length === 0 ? '_None_' : state.fixes.map(f => `- **${f.finding.file || 'Item'}**: ${f.action}`).join('\n')}

---

## ⚠️ Failed / Errors
${state.failures.length === 0 ? '_None_' : state.failures.map(f => `- **${f.finding.file || 'Item'}**: ${f.reason}`).join('\n')}

---

## 👤 Requires Human Approval
${state.pendingApproval.length === 0 ? '_None_' : state.pendingApproval.map(p => `- **${p.finding.file || 'Item'}**: ${p.reason} (Snippet: \`${p.finding.snippet}\`)`).join('\n')}
`;

    const reportPath = path.resolve('morning-report.md');
    const timestampedReportPath = path.join(runsDir, `morning-report-${timestamp}.md`);
    
    await fs.writeFile(reportPath, reportContent, 'utf8');
    await fs.writeFile(timestampedReportPath, reportContent, 'utf8');

    await recordStepCompletion(state, 'report');
    await logMessage(`Morning Report generated successfully at ${reportPath}`);
  } else {
    await logMessage('Step 3: Morning Report already generated.');
  }

  await logMessage('NightOps workflow completed successfully.');
  return state;
}
