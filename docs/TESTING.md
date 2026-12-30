# Testing Guide

## Automated Test Suite
Run all unit, security, and acceptance tests:
```bash
npm test
```
Test files:
- `tests/financial.test.ts` — Electricity calculation, rent + previous dues, partial/final payments, deposit settlement.
- `tests/security.test.ts` — JWT signing/verification, IDOR prevention, file upload validation.
- `tests/acceptance.test.ts` — End-to-end DB acceptance test for Demo Tenant A (Room F01: ₹4,000 rent + ₹480 electricity + ₹200 previous due = ₹4,680; partial ₹2,000 -> ₹2,680; final ₹2,680 -> ₹0; duplicate bill prevention).

## Static Verification
```bash
npm run lint
npm run typecheck
npm run build
```
