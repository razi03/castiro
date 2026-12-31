/**
 * Smoke tests for src/utils/billing-helpers.ts.
 *
 * These tests are intentionally pure — they exercise only the in-memory tier
 * configuration tables and helper resolvers, with no I/O of any kind. They
 * lock down the demo-critical TRIAL initial wallet (5000 Credits) and confirm
 * the tier resolver returns the canonical configs.
 */
import { describe, expect, it } from 'vitest';
import {
  TRIAL_TIER_LIMITS,
  CORE_TIER_LIMITS,
  PRO_TIER_LIMITS,
  getTierConfig,
} from '../src/utils/billing-helpers';

describe('billing-helpers tier definitions', () => {
  it('TRIAL grants 5000 Credits on wallet creation', () => {
    expect(TRIAL_TIER_LIMITS.creditAllowance.initialCredits).toBe(5000);
  });

  it('TRIAL monthly quota matches initial Credits (demo-friendly reset)', () => {
    expect(TRIAL_TIER_LIMITS.creditAllowance.monthlyQuota).toBe(5000);
  });

  it('TRIAL costPerToken is a positive finite number', () => {
    const cost = TRIAL_TIER_LIMITS.creditAllowance.costPerToken;
    expect(typeof cost).toBe('number');
    expect(Number.isFinite(cost)).toBe(true);
    expect(cost).toBeGreaterThan(0);
  });

  it('CORE tier carries a positive monthly quota and dailyBonus', () => {
    expect(CORE_TIER_LIMITS.creditAllowance.monthlyQuota).toBeGreaterThan(0);
    expect(CORE_TIER_LIMITS.creditAllowance.dailyBonus).toBeGreaterThan(0);
  });

  it('PRO tier has unlimited cast/protocol content limits', () => {
    expect(PRO_TIER_LIMITS.contentLimits.maxCastMembersLimit).toBe(Infinity);
    expect(PRO_TIER_LIMITS.contentLimits.maxProtocolsLimit).toBe(Infinity);
  });
});

describe('getTierConfig', () => {
  it("returns TRIAL_TIER_LIMITS for 'trial'", () => {
    expect(getTierConfig('trial')).toBe(TRIAL_TIER_LIMITS);
  });

  it("returns CORE_TIER_LIMITS for 'core'", () => {
    expect(getTierConfig('core')).toBe(CORE_TIER_LIMITS);
  });

  it("returns PRO_TIER_LIMITS for 'pro'", () => {
    expect(getTierConfig('pro')).toBe(PRO_TIER_LIMITS);
  });

  it('falls back to TRIAL_TIER_LIMITS for an unknown tier', () => {
    expect(getTierConfig('enterprise-unicorn')).toBe(TRIAL_TIER_LIMITS);
  });
});
