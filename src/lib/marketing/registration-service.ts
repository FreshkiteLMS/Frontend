// Free-training registration: writes to the same Firestore project the website uses,
// so existing records and its admin dashboard keep working.
//
// Uses Firestore's REST API instead of the Firebase SDK (no extra dependency or
// ~100 kB of JavaScript). The request is the same atomic pair of writes the SDK sent:
//   studentRegistrations/{autoId}        the registration itself
//   registrationEmails/{normalizedEmail} create-only lock: one registration per email
// firestore.rules validates every field and denies all public reads.

import { EMAIL_LOCKS_COLLECTION, REGISTRATIONS_COLLECTION } from "./registration";
import type { RegistrationInput } from "./content";

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const SUBMIT_TIMEOUT_MS = 20_000;

/** Without these settings the page offers phone and WhatsApp instead of a form that cannot submit. */
export const isRegistrationConfigured = Boolean(PROJECT_ID && API_KEY);

export type RegistrationErrorCode = "rejected" | "network" | "timeout" | "unavailable" | "unknown";

const MESSAGES: Record<RegistrationErrorCode, string> = {
  rejected:
    "We couldn't complete your registration. If you have already registered with this email address, you don't need to register again. Otherwise, please check your details and try again.",
  network: "We couldn't reach our servers. Please check your internet connection and try again.",
  timeout:
    "We couldn't confirm your registration because the connection timed out. Please check your internet connection and try again. If you submitted before, your registration may already have been received.",
  unavailable: "Registration is temporarily unavailable. Please try again later or contact us by phone.",
  unknown: "Something went wrong while submitting your registration. Please try again.",
};

export class RegistrationError extends Error {
  constructor(public code: RegistrationErrorCode) {
    super(MESSAGES[code]);
    this.name = "RegistrationError";
  }
}

const ID_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
function newDocumentId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  return Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join("");
}

/** The Firestore `documents:commit` body for one registration. Exported for tests. */
export function buildCommit(projectId: string, id: string, data: RegistrationInput) {
  const root = `projects/${projectId}/databases/(default)/documents`;
  const text = (value: string) => ({ stringValue: value });
  return {
    writes: [
      {
        update: {
          name: `${root}/${REGISTRATIONS_COLLECTION}/${id}`,
          fields: {
            fullName: text(data.fullName),
            email: text(data.email),
            phoneNumber: text(data.phoneNumber),
            collegeName: text(data.collegeName),
            branch: text(data.branch),
            status: text("registered"),
          },
        },
        updateTransforms: [{ fieldPath: "registeredAt", setToServerValue: "REQUEST_TIME" }],
      },
      {
        update: { name: `${root}/${EMAIL_LOCKS_COLLECTION}/${data.email}`, fields: { registrationId: text(id) } },
        updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
      },
    ],
  };
}

/** Resolves only after Firestore confirms the write. `data` must already be validated and normalized. */
export async function submitRegistration(data: RegistrationInput): Promise<void> {
  if (!PROJECT_ID || !API_KEY) throw new RegistrationError("unavailable");

  let res: Response;
  try {
    res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:commit?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCommit(PROJECT_ID, newDocumentId(), data)),
        signal: AbortSignal.timeout(SUBMIT_TIMEOUT_MS),
      }
    );
  } catch (err) {
    throw new RegistrationError(err instanceof DOMException && err.name === "TimeoutError" ? "timeout" : "network");
  }
  if (res.ok) return;
  // Log only the status, never the student's details.
  console.error("Registration write failed:", res.status);
  if (res.status === 400 || res.status === 403 || res.status === 409) throw new RegistrationError("rejected");
  if (res.status === 429 || res.status >= 500) throw new RegistrationError("unavailable");
  throw new RegistrationError("unknown");
}
