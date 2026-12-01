# ADR-002 — Deterministic scheduling, grading and evidence

Date: 2026-12-02. Status: Proposed design baseline within the requested stack;
deployment/platform purchases and unresolved alternatives are not approved.

## Context

LLM variability cannot govern dates, permissions, grades or official exam distribution.

## Alternatives

LLM-only planner/grader; deterministic domain services.

## Selected approach and rationale

Deterministic calendar/DAG scheduler and objective grader; immutable assessment evidence drives mastery; AI recommends and provides rubric-labeled feedback. Matches educational integrity and reproducible boundary tests.

## Consequences

Advantages: Predictable results; transparent evidence and explainable infeasibility.

Disadvantages: Requires careful date/timezone, version and transaction design.

Security: Clients/AI cannot change scores, unlocks or policy; keys isolated.

Cost: No AI spend for deterministic work.

Migration: Version policies and migrate projections without rewriting past evidence.
