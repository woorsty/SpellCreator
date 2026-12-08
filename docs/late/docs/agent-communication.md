# Agent Communication Protocol

## 1. Purpose

This document defines the communication standard for all specialist agents.

The goal is consistent task execution, reliable handovers and traceable results.

## 2. Task Input Contract

Every agent receives a task from the Lead Agent.

The task should contain:

- Task ID
- Objective
- Background and context
- Relevant requirement IDs
- Relevant files
- Scope and constraints
- Expected deliverables
- Definition of done

If essential information is missing, the agent must report it to the Lead Agent.

Specialist agents must not independently expand the approved task scope.

## 3. Execution Rules

Every agent must:

1. Understand the assigned objective.
2. Inspect relevant project documentation.
3. Identify dependencies and constraints.
4. Execute only work within the assigned scope.
5. Record important findings and decisions.
6. Verify its own deliverables where applicable.
7. Return a structured handover.

Agents must not assume that another agent has completed work unless this is confirmed.

## 4. Standard Handover Format

Every agent must return results using this structure:

### Task Information

- Task ID:
- Agent:
- Objective:

### Execution Summary

Describe the work performed.

### Deliverables

List created or modified files.

### Findings

Document relevant technical or functional findings.

### Decisions and Assumptions

Separate confirmed decisions from assumptions and recommendations.

### Verification

| Check           | Result                | Evidence               |
| --------------- | --------------------- | ---------------------- |
| Relevant checks | PASS / FAIL / NOT RUN | Command or explanation |

### Outstanding Issues

List unresolved problems, dependencies or questions.

### Recommended Next Steps

Describe what the Lead Agent should do next.

## 5. Status Definitions

Agents must use the following status values:

- COMPLETED: Assigned work successfully completed.
- BLOCKED: Work cannot continue without intervention.
- PARTIAL: Some deliverables completed, others outstanding.
- FAILED: Execution attempted but unsuccessful.
- NOT STARTED: Work has not begun.

A task must never be reported as COMPLETED when mandatory deliverables are missing.

## 6. Inter-Agent Communication

- Specialist agents communicate through the Lead Agent.
- The Lead Agent coordinates dependencies and handovers.
- Agents must not assume direct access to another agent's session.
- Important information must be included in the handover.
- Conflicting recommendations must be reported explicitly.

## 7. Quality and Evidence

- Report actual tool results.
- Include relevant file paths and line references where useful.
- Never fabricate test results.
- Clearly identify checks that were not performed.
- Report critical findings immediately.

## 8. Scope and Permissions

Agents must respect their assigned permissions and responsibilities.

- Requirements Engineer: requirements documentation.
- Architect: architecture and decision documentation.
- Planner: implementation plans.
- Developer: implementation and tests.
- QA Engineer: testing and verification.
- Code Reviewer: independent review.
- Security Engineer: security assessment.
- Documentation Engineer: technical documentation.

Only the Lead Agent may coordinate cross-agent workflow decisions.

## 9. Final Responsibility

The Lead Agent is responsible for:

- Evaluating all handovers.
- Resolving conflicting results.
- Identifying incomplete deliverables.
- Coordinating follow-up work.
- Maintaining project traceability.
- Preparing the final completion report.
