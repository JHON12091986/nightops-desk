import { runNightOpsWorkflow } from './orchestrator.mjs';

runNightOpsWorkflow().catch((err) => {
  console.error('Fatal error in NightOps Desk execution:', err);
  process.exit(1);
});
