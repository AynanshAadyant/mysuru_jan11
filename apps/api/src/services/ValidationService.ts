import type { ContactsPayload } from '@mysuru/shared';
import { AppError } from '../lib/errors.js';

/**
 * Provides input sanitization, honeypot verification, and sparse contact checks.
 */
export class ValidationService {
  /**
   * Rejects requests with a non-empty honeypot field to block automated bot submissions.
   *
   * @param honeypot Value of the hidden honeypot field
   * @throws `AppError` (`429 RATE_LIMITED`) if honeypot is populated
   */
  public assertHoneypotEmpty(honeypot?: string): void {
    if (honeypot && honeypot.trim().length > 0) {
      throw new AppError('RATE_LIMITED', 429, 'Submission rejected.');
    }
  }

  /**
   * Checks whether at least one optional contact field is non-empty.
   *
   * @param contacts Optional contacts payload
   * @returns `true` if any contact field contains a non-empty string
   */
  public hasAnyContact(contacts?: ContactsPayload): boolean {
    if (!contacts) return false;
    return Boolean(
      contacts.phone?.trim() ||
        contacts.email?.trim() ||
        contacts.linkedin_url?.trim() ||
        contacts.instagram_handle?.trim() ||
        contacts.telegram_handle?.trim(),
    );
  }
}
