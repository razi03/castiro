/**
 * Smoke tests for src/services/email.service.ts.
 *
 * We test the demo-email predicate that lives on EmailService. The method is
 * declared private in TypeScript, so we reach it via a typed bracket-access
 * cast — TypeScript's `private` is a compile-time marker, not a runtime one,
 * and exposing this for testing avoids leaking the helper into production
 * surface area. We also verify by side-effect that sendVerificationEmail
 * short-circuits for demo emails and never touches SMTP.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Mock nodemailer BEFORE importing the service so the constructor never tries
// to build a real transporter against a real SMTP host.
vi.mock('nodemailer', () => {
  const sendMail = vi.fn().mockResolvedValue({ messageId: 'mock-id' });
  return {
    default: {
      createTransport: vi.fn(() => ({ sendMail })),
    },
    createTransport: vi.fn(() => ({ sendMail })),
  };
});

import { EmailService } from '../src/services/email.service';
import nodemailer from 'nodemailer';

type DemoPredicate = (email: string) => boolean;

const getIsDemoEmail = (svc: EmailService): DemoPredicate => {
  // Bracket access bypasses TS `private` (which is purely a compile-time
  // visibility marker) without modifying the source file.
  const fn = (svc as unknown as { isDemoEmail: DemoPredicate }).isDemoEmail;
  return fn.bind(svc);
};

describe('EmailService.isDemoEmail', () => {
  const service = new EmailService();
  const isDemoEmail = getIsDemoEmail(service);

  it('flags demo@example.com as a demo address', () => {
    expect(isDemoEmail('demo@example.com')).toBe(true);
  });

  it('flags razi@demo.com as a demo address (domain contains "demo")', () => {
    expect(isDemoEmail('razi@demo.com')).toBe(true);
  });

  it('does NOT flag user@gmail.com as a demo address', () => {
    expect(isDemoEmail('user@gmail.com')).toBe(false);
  });

  it('is case-insensitive — DEMO@x.com matches', () => {
    expect(isDemoEmail('DEMO@x.com')).toBe(true);
  });

  it('returns false for an empty string', () => {
    expect(isDemoEmail('')).toBe(false);
  });
});

describe('EmailService.sendVerificationEmail demo short-circuit', () => {
  beforeEach(() => {
    // Make sure transporter creation logic runs with credentials present so
    // we can assert that the demo path still bypasses sendMail.
    process.env.EMAIL_USER = 'test@example.com';
    process.env.EMAIL_PASS = 'fake-password';
  });

  afterEach(() => {
    delete process.env.EMAIL_USER;
    delete process.env.EMAIL_PASS;
  });

  it('does not invoke SMTP sendMail for demo emails', async () => {
    const service = new EmailService();
    await service.sendVerificationEmail('demo@example.com', '123456');

    // The mocked transporter instance is whatever createTransport returned.
    const createTransportMock = (nodemailer as unknown as {
      createTransport: ReturnType<typeof vi.fn>;
    }).createTransport;
    const transporters = createTransportMock.mock.results.map(r => r.value);
    for (const t of transporters) {
      expect(t.sendMail).not.toHaveBeenCalled();
    }
  });
});
