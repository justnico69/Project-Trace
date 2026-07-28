/**
 * K6 Load Test — TRACE Portal: 40 Concurrent Students
 * ======================================================
 * Simulates 40 students simultaneously:
 *   1. Logging in
 *   2. Loading their dashboard to find the active quiz
 *   3. Submitting the quiz with answers
 *
 * Prerequisites:
 *   1. K6 installed: https://k6.io/docs/get-started/installation/
 *   2. Dev server running: npm run dev
 *   3. Seed script run: npx tsx scripts/seed-loadtest.ts
 *   4. LOADTEST_SECRET set in .env and exported in your shell:
 *        $env:LOADTEST_SECRET = "your-secret-here"   (PowerShell)
 *
 * Run:
 *   k6 run tests/load/student-flow.js
 *
 * Run against a deployed URL:
 *   k6 run --env BASE_URL=https://your-vercel-app.vercel.app tests/load/student-flow.js
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const LOADTEST_SECRET = __ENV.LOADTEST_SECRET || 'your-loadtest-secret-here';
const STUDENT_COUNT = 40;
const STUDENT_PIN = '123456';

// Build student IDs: LT-001 ... LT-040
function buildStudentId(i) {
  return `LT-${String(i).padStart(3, '0')}`;
}

// ---------------------------------------------------------------------------
// Custom Metrics
// ---------------------------------------------------------------------------
const loginFailRate = new Rate('login_failures');
const dashboardFailRate = new Rate('dashboard_failures');
const submitFailRate = new Rate('submit_failures');

const loginDuration = new Trend('login_duration_ms', true);
const dashboardDuration = new Trend('dashboard_duration_ms', true);
const submitDuration = new Trend('submit_duration_ms', true);

// ---------------------------------------------------------------------------
// Thresholds — what "passing" means
// ---------------------------------------------------------------------------
export const options = {
  // Ramp up 40 VUs quickly, hold, then ramp down
  stages: [
    { duration: '10s', target: 40 }, // Ramp up to 40 students in 10 seconds
    { duration: '30s', target: 40 }, // Hold 40 VUs for 30 seconds
    { duration: '5s', target: 0 },   // Ramp down
  ],
  thresholds: {
    // 95% of ALL requests must complete within 2 seconds
    http_req_duration: ['p(95)<2000'],
    // Error rate across all requests must stay under 1%
    http_req_failed: ['rate<0.01'],
    // Specific step failures
    login_failures: ['rate<0.01'],
    dashboard_failures: ['rate<0.01'],
    submit_failures: ['rate<0.01'],
    // Step-specific latency targets
    login_duration_ms: ['p(95)<1500'],
    dashboard_duration_ms: ['p(95)<1500'],
    submit_duration_ms: ['p(95)<2000'],
  },
};

// ---------------------------------------------------------------------------
// Shared request headers
// ---------------------------------------------------------------------------
const loadtestHeaders = {
  'Content-Type': 'application/json',
  'x-loadtest-secret': LOADTEST_SECRET,
};

// ---------------------------------------------------------------------------
// Sample answers that will be submitted (intentionally not all correct
// to simulate realistic student behavior — mix of right and wrong answers)
// ---------------------------------------------------------------------------
function buildAnswers(activityId) {
  // Randomly vary answers to simulate realistic student behavior
  const vu = __VU; // Each Virtual User has a unique ID (1-40)
  return {
    q1: vu % 2 === 0 ? 1 : 0,           // MCQ: alternates correct/wrong
    q2: 2,                               // MCQ: always correct
    q3: vu % 3 === 0 ? 0 : 1,           // MCQ: mostly correct
    q4: 2,                               // MCQ: always correct
    q5: [                                // Parson's: correct order
      'public class Main {',
      'public static void main(String[] args) {',
      'System.out.println("Hello, World!");',
      '}',
      '}',
    ],
    q6: `public class Main {\n  public static void main(String[] args) {\n    int a = 5;\n    int b = 10;\n    System.out.println("Sum: " + (a + b));\n  }\n}`, // Debug: correct
  };
}

// ---------------------------------------------------------------------------
// Main Test Function — runs once per Virtual User
// ---------------------------------------------------------------------------
export default function () {
  // Each VU maps to a unique student (VU 1 = LT-001, VU 2 = LT-002, etc.)
  const vuIndex = ((__VU - 1) % STUDENT_COUNT) + 1;
  const universityId = buildStudentId(vuIndex);

  // ─── Step 1: Login ──────────────────────────────────────────────────────
  const loginStart = Date.now();
  const loginRes = http.post(
    `${BASE_URL}/api/loadtest/login`,
    JSON.stringify({ universityId, pin: STUDENT_PIN }),
    { headers: loadtestHeaders }
  );
  loginDuration.add(Date.now() - loginStart);

  const loginOk = check(loginRes, {
    'Login: status is 200': (r) => r.status === 200,
    'Login: access_token present': (r) => {
      try {
        return !!JSON.parse(r.body).access_token;
      } catch {
        return false;
      }
    },
  });

  loginFailRate.add(!loginOk);

  if (!loginOk) {
    console.error(`[VU ${__VU}] Login failed for ${universityId}: ${loginRes.status} ${loginRes.body}`);
    return; // Stop this VU's iteration — can't proceed without a token
  }

  const { access_token } = JSON.parse(loginRes.body);
  const authHeaders = {
    ...loadtestHeaders,
    'Authorization': `Bearer ${access_token}`,
  };

  sleep(0.5); // Brief pause to simulate page load after login

  // ─── Step 2: Load Dashboard ─────────────────────────────────────────────
  const dashStart = Date.now();
  const dashRes = http.get(`${BASE_URL}/api/loadtest/dashboard`, { headers: authHeaders });
  dashboardDuration.add(Date.now() - dashStart);

  const dashOk = check(dashRes, {
    'Dashboard: status is 200': (r) => r.status === 200,
    'Dashboard: activities array present': (r) => {
      try {
        const body = JSON.parse(r.body);
        return Array.isArray(body.activities);
      } catch {
        return false;
      }
    },
  });

  dashboardFailRate.add(!dashOk);

  if (!dashOk) {
    console.error(`[VU ${__VU}] Dashboard failed for ${universityId}: ${dashRes.status} ${dashRes.body}`);
    return;
  }

  const { activities } = JSON.parse(dashRes.body);

  if (activities.length === 0) {
    console.warn(`[VU ${__VU}] No active activities found for ${universityId}. Did you run the seed script?`);
    return;
  }

  // Pick the first available activity
  const activity = activities[0];
  const activityId = activity.id;

  sleep(1); // Simulate the student reviewing the quiz before starting

  // ─── Step 3: Submit Quiz ─────────────────────────────────────────────────
  const submitStart = Date.now();
  const submitRes = http.post(
    `${BASE_URL}/api/loadtest/submit`,
    JSON.stringify({
      activityId,
      answers: buildAnswers(activityId),
      focusLost: false,
    }),
    { headers: authHeaders }
  );
  submitDuration.add(Date.now() - submitStart);

  const submitOk = check(submitRes, {
    'Submit: status is 200': (r) => r.status === 200,
    'Submit: success true': (r) => {
      try {
        return JSON.parse(r.body).success === true;
      } catch {
        return false;
      }
    },
    'Submit: score present': (r) => {
      try {
        return typeof JSON.parse(r.body).score === 'number';
      } catch {
        return false;
      }
    },
  });

  submitFailRate.add(!submitOk);

  if (!submitOk) {
    console.error(`[VU ${__VU}] Submit failed for ${universityId}: ${submitRes.status} ${submitRes.body}`);
  } else {
    const { score } = JSON.parse(submitRes.body);
    console.log(`[VU ${__VU}] ✅ ${universityId} submitted — Score: ${score?.toFixed(1)}%`);
  }

  sleep(0.5);
}

// ---------------------------------------------------------------------------
// Summary Handler — printed after test completes
// ---------------------------------------------------------------------------
export function handleSummary(data) {
  const p95 = data.metrics.http_req_duration?.values?.['p(95)'];
  const failRate = data.metrics.http_req_failed?.values?.rate;
  const passed = data.metrics.checks?.values?.passes;
  const failed = data.metrics.checks?.values?.fails;

  return {
    stdout: `
╔══════════════════════════════════════════════════════════════╗
║            TRACE Portal — Load Test Summary                  ║
╠══════════════════════════════════════════════════════════════╣
║  Overall p95 response time : ${String(p95?.toFixed(0) ?? 'N/A').padEnd(6)} ms                   ║
║  Request failure rate      : ${String(((failRate ?? 0) * 100).toFixed(2) + '%').padEnd(10)}               ║
║  Checks passed             : ${String(passed ?? 0).padEnd(6)}                        ║
║  Checks failed             : ${String(failed ?? 0).padEnd(6)}                        ║
╚══════════════════════════════════════════════════════════════╝
    `,
  };
}
