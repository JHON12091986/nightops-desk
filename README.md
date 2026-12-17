# NightOps Desk 🌙🤖

NightOps Desk is an overnight incident and tech debt watcher designed using the Omega SDK (`@future-agi/omega-sdk`, `@future-agi/omega-core`, `@future-agi/omega-memory`). It runs autonomous night watches, scanning logs, test errors, and static analysis issues, classifying safe fixes, applying verified repairs, and producing a comprehensive Morning Report.

## Features

1. **Triage / Watcher Agent**: Scans local logs, test results, and SonarQube issues, identifying and classifying incidents.
2. **Fixer Agent**: Applies and verifies automated safe fixes using Omega governed commands and tests.
3. **Crash-Safe Persistence ("Pull-the-Plug" Resilience)**: Persists step-by-step progress to disk (`state/workflow-state.json`), enabling instant resumption from the last completed step after an interruption or restart.
4. **Timestamped Execution Logs**: Writes detailed run logs to `runs/`.
5. **Morning Report Generation**: Automatically outputs a concise markdown summary (`morning-report.md`) detailing what was fixed, what failed, and what requires human approval.

## Setup & Installation

1. Ensure Node.js 22.18.0 or later is installed.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy configuration environment:
   ```bash
   cp .env.example .env
   ```

## Usage

Run the overnight watcher workflow:
```bash
npm start
```

Run tests and verification:
```bash
npm test
```
