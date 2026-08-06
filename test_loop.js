const providers = [
  { providerId: "vidme", retryLimit: 1, state: "READY" },
  { providerId: "multi", retryLimit: 2, state: "READY" },
  { providerId: "smash", retryLimit: 1, state: "OFFLINE" }, // Should skip offline
];

const sessionState = {
  sessionId: "test",
  attempts: {}
};

function recordAttempt(providerId) {
  if (!sessionState.attempts[providerId]) {
    sessionState.attempts[providerId] = 0;
  }
  sessionState.attempts[providerId]++;
}

function getNextCandidate(providers, currentIndex) {
  const startIdx = currentIndex === -1 ? 0 : currentIndex + 1;
  for (let i = 0; i < providers.length; i++) {
     const checkIdx = (startIdx + i) % providers.length;
     const p = providers[checkIdx];
     const attempts = sessionState.attempts[p.providerId] || 0;
     
     if (attempts < (p.retryLimit || 1) && p.state !== "DISABLED" && p.state !== "OFFLINE") {
       return checkIdx;
     }
  }
  return -1;
}

let currentIndex = -1;
let iterationCount = 0;

console.log("Testing Smart Failover Logic...");

while (iterationCount < 10) {
  currentIndex = getNextCandidate(providers, currentIndex);
  
  if (currentIndex === -1) {
    console.log("Exhausted all providers gracefully. No infinite loop.");
    break;
  }
  
  const p = providers[currentIndex];
  console.log(`Selected Provider: ${p.providerId}`);
  recordAttempt(p.providerId);
  iterationCount++;
}

if (iterationCount >= 10) {
  console.log("ERROR: Infinite loop detected!");
}
