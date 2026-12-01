# ADR-001 — Modular monorepo and server-mediated operational data

Date: 2026-12-02. Status: Proposed design baseline within the requested stack;
deployment/platform purchases and unresolved alternatives are not approved.

## Context

A broad SaaS scope needs maintainable boundaries without early distributed operations.

## Alternatives

Microservices; direct browser Firestore business writes; modular API.

## Selected approach and rationale

One Express API, React SPA and shared public contracts in npm workspaces; all operational database access through API initially. Fits requested stack and centralizes policy/transaction evidence.

## Consequences

Advantages: Fewer deployment/IAM failure modes; testable domain interfaces.

Disadvantages: API dependency for reads and no automatic client offline Firestore behavior.

Security: Deny client rules; Admin bypass requires independent owner/capability checks.

Cost: Low initial service count; avoid speculative queues/vector infrastructure.

Migration: Extract measured bottlenecks later through existing interfaces; no stack replacement.
