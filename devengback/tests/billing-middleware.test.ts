/**
 * Smoke tests for src/middleware/billing.middleware.ts.
 *
 * The middleware enforces trial-expiry / out-of-Credits gates for real users,
 * but short-circuits to next() for any email containing "demo" so live demos
 * never hit billing walls. We mock BillingService entirely so no DB calls
 * are made — the tests assert pure control-flow.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';

// Mock BillingService BEFORE importing the middleware so the import graph
// resolves to our stubs and no Sequelize models are touched.
vi.mock('../src/services/billing.service', () => ({
  BillingService: {
    getUserSubscriptionWithTrial: vi.fn(),
    applyDailyAndMonthlyResets: vi.fn(),
  },
}));

import { ensureBillingAccess } from '../src/middleware/billing.middleware';
import { BillingService } from '../src/services/billing.service';

interface MockReq {
  user?: { id?: string; email?: string };
  path?: string;
  method?: string;
}

const buildRes = () => {
  const res: Partial<Response> & {
    status: ReturnType<typeof vi.fn>;
    json: ReturnType<typeof vi.fn>;
  } = {
    status: vi.fn().mockReturnThis() as unknown as ReturnType<typeof vi.fn>,
    json: vi.fn().mockReturnThis() as unknown as ReturnType<typeof vi.fn>,
  };
  return res;
};

describe('ensureBillingAccess', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls next() immediately for a demo email without touching BillingService', async () => {
    const req = {
      user: { id: 'u1', email: 'demo@example.com' },
      path: '/chat',
      method: 'POST',
    } as MockReq;
    const res = buildRes();
    const next: NextFunction = vi.fn();

    await ensureBillingAccess(
      req as unknown as Request,
      res as unknown as Response,
      next
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
    expect(BillingService.getUserSubscriptionWithTrial).not.toHaveBeenCalled();
  });

  it('matches "demo" case-insensitively (RAZI@DEMO.io bypasses billing)', async () => {
    const req = {
      user: { id: 'u2', email: 'RAZI@DEMO.io' },
      path: '/chat',
      method: 'POST',
    } as MockReq;
    const res = buildRes();
    const next: NextFunction = vi.fn();

    await ensureBillingAccess(
      req as unknown as Request,
      res as unknown as Response,
      next
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(BillingService.getUserSubscriptionWithTrial).not.toHaveBeenCalled();
  });

  it('rejects unauthenticated requests with 401', async () => {
    const req = { user: undefined, path: '/chat', method: 'POST' } as MockReq;
    const res = buildRes();
    const next: NextFunction = vi.fn();

    await ensureBillingAccess(
      req as unknown as Request,
      res as unknown as Response,
      next
    );

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('does NOT bypass billing for a non-demo email — falls into BillingService path', async () => {
    // Force the BillingService path to throw so we can detect that the demo
    // shortcut was not taken without needing to model a full subscription.
    (BillingService.getUserSubscriptionWithTrial as ReturnType<
      typeof vi.fn
    >).mockRejectedValue(new Error('boom'));

    const req = {
      user: { id: 'u3', email: 'someone@example.com' },
      path: '/chat',
      method: 'POST',
    } as MockReq;
    const res = buildRes();
    const next: NextFunction = vi.fn();

    await ensureBillingAccess(
      req as unknown as Request,
      res as unknown as Response,
      next
    );

    expect(BillingService.getUserSubscriptionWithTrial).toHaveBeenCalledWith('u3');
    expect(next).not.toHaveBeenCalled();
    // The catch branch should emit a 500.
    expect(res.status).toHaveBeenCalledWith(500);
  });
});
