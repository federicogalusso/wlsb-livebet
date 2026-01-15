import http from "k6/http";
import { check, group, sleep } from "k6";

const gatewayUrl = __ENV.GATEWAY_URL || "http://localhost:8080";
const userEmail = __ENV.TEST_USER_EMAIL || "user1@wlsb.com";
const userPassword = __ENV.TEST_USER_PASSWORD || "test123!";
const client_id = __ENV.TEST_CLIENT_ID || "client-app-1";
const client_secret = __ENV.TEST_CLIENT_SECRET || "secret1";

export const options = {
  scenarios: {
    baseline: {
      executor: "constant-arrival-rate",
      rate: parseInt(__ENV.BASELINE_RATE || "10", 10),
      timeUnit: "1s",
      duration: "2m",
      preAllocatedVUs: 50,
      maxVUs: 200,
      exec: "baselineScenario",
    },
    spike: {
      executor: "ramping-arrival-rate",
      startRate: 10,
      timeUnit: "1s",
      stages: [
        { target: 10, duration: "1m" },
        { target: 200, duration: "1m" },
        { target: 200, duration: "30s" },
        { target: 50, duration: "30s" },
      ],
      preAllocatedVUs: 200,
      maxVUs: 600,
      exec: "spikeScenario",
    },
  },
  thresholds: {
    "http_req_duration{scenario:baseline}": ["p(95)<500"],
    "http_req_duration{scenario:spike}": ["p(95)<800"],
    "http_req_failed": ["rate<0.01"],
  },
};

export function setup() {
  const loginRes = http.post(
    `${gatewayUrl}/api/idp/auth/login`,
    JSON.stringify({
      email: userEmail,
      password: userPassword,
      client_id: client_id,
      client_secret: client_secret,
    }),
    {
      headers: {
        "Content-Type": "application/json",
      },
    }
  );

  

  check(loginRes, {
    "login succeeded": (r) => r.status === 200 && r.json("accessToken"),
  });


  return {
    accessToken: loginRes.json("accessToken"),
  };
}

export function baselineScenario(data) {
  runScenario(data.accessToken, "baseline");
}

export function spikeScenario(data) {
  runScenario(data.accessToken, "spike");
}

function runScenario(token, scenarioName) {
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  group(`${scenarioName} - browse events`, () => {
    const eventsRes = http.get(`${gatewayUrl}/api/web/events`, {
      headers: authHeaders,
    });

    check(eventsRes, {
      "events list 200": (r) => r.status === 200,
    });
  });

  group(`${scenarioName} - view balance`, () => {
    const balanceRes = http.get(`${gatewayUrl}/api/web/balance`, {
      headers: authHeaders,
    });
    check(balanceRes, {
      "balance 200": (r) => r.status === 200,
    });
  });

  group(`${scenarioName} - history`, () => {
    const betsRes = http.get(`${gatewayUrl}/api/web/bets`, {
      headers: authHeaders,
    });
    check(betsRes, {
      "bets 200": (r) => r.status === 200,
    });
  });

  sleep(Math.random() * 2 + 1);
}
