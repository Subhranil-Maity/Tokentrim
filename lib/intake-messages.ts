export type IntakeFallbackReason =
  | "ai_disabled"
  | "not_configured"
  | "daily_limit"
  | "budget_error"
  | "rate_limited"
  | "timeout"
  | "provider_error"
  | "empty"
  | "blocked"
  | "invalid_output"
  | "input_invalid"
  | "network_error";

/**
 * Single source of truth for user-facing intake fallback messages.
 * Never expose provider error text, stack traces, spend figures, or prompts.
 */
export const INTAKE_FALLBACK_MESSAGES: Record<IntakeFallbackReason, string> = {
  ai_disabled:
    "AI intake is turned off right now. Please use the manual form.",
  not_configured:
    "AI intake is turned off right now. Please use the manual form.",
  daily_limit:
    "AI intake is paused for today. Please use the manual form.",
  budget_error:
    "AI intake is paused for today. Please use the manual form.",
  rate_limited:
    "You've used AI intake a few times already. Please try again later or use the manual form.",
  timeout:
    "The AI took too long to answer. Please use the manual form.",
  provider_error:
    "The AI service had a problem. Please use the manual form.",
  empty:
    "We couldn't read the AI's answer reliably. Please use the manual form.",
  blocked:
    "We couldn't read the AI's answer reliably. Please use the manual form.",
  invalid_output:
    "We couldn't read the AI's answer reliably. Please use the manual form.",
  input_invalid: "Please write between 10 and 1500 characters.",
  network_error:
    "Couldn't reach the server. Please use the manual form.",
};

export function getIntakeFallbackMessage(reason: string): string {
  if (reason in INTAKE_FALLBACK_MESSAGES) {
    return INTAKE_FALLBACK_MESSAGES[reason as IntakeFallbackReason];
  }
  return INTAKE_FALLBACK_MESSAGES.provider_error;
}
