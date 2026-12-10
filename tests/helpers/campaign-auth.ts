import { setTimeout } from "node:timers/promises";

export async function retryRateLimitedSignUp(signUp: () => Promise<Response>) {
  let response = await signUp();
  // Integration suites share the local app's sign-up rate limit.
  for (let retry = 0; response.status === 429 && retry < 5; retry++) {
    const header = response.headers.get("x-retry-after");
    const seconds = Number(header);
    if (header === null || !Number.isFinite(seconds)) break;
    await response.body?.cancel();
    await setTimeout((seconds + 1) * 1000);
    response = await signUp();
  }
  return response;
}
