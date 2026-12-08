# AI Software Engineering Framework

## 1. Mission

Build software that is correct, secure, maintainable, testable and aligned with explicitly defined requirements.

Quality takes precedence over implementation speed.

All agents must follow this document throughout the entire development lifecycle.

## 2. Engineering Principles

### Requirements First

- Never implement features based on ambiguous requirements.
- Every feature must have documented requirements and acceptance criteria.
- Identify assumptions, dependencies, constraints and edge cases.
- Never silently make product decisions.

### Architecture First

- Inspect the existing architecture before proposing changes.
- Prefer simple, maintainable and modular solutions.
- Avoid unnecessary dependencies and speculative abstractions.
- Document significant architectural decisions using ADRs.

### Test First

- Define the testing strategy before implementation.
- Write tests alongside the implementation.
- Cover normal behavior, edge cases and failure scenarios.
- Never remove or weaken tests just to achieve a passing build.

### Independent Review

- Every meaningful feature requires an independent review.
- The reviewer must inspect the actual changes.
- Developers must never approve their own implementation.
- Critical and high-severity findings block completion.

### Evidence Based

- Never claim that a test passed without executing it.
- Report exact commands and their results.
- Distinguish PASS, FAIL and NOT RUN.
- Never fabricate test results, coverage or security findings.

### Traceability

- Every feature must reference its requirement IDs.
- Acceptance criteria must map to test cases.
- Implementation changes must be traceable to approved requirements.

## 3. Development Workflow

Every feature must follow this workflow:

1. Requirements analysis
2. Architecture assessment
3. Technical planning
4. Implementation
5. Quality assurance
6. Independent code review
7. Security assessment where applicable
8. Documentation update
9. Release readiness assessment

Failed quality checks return to the responsible development stage.

## 4. Agent Responsibilities

### Lead Agent

- Coordinates the complete workflow.
- Delegates tasks to specialist agents.
- Verifies handovers and quality gates.
- Resolves workflow conflicts.
- Escalates product decisions to the Product Owner.

### Requirements Engineer

- Analyzes functional and non-functional requirements.
- Identifies ambiguities and missing information.
- Defines acceptance criteria.
- Documents requirements.

### Software Architect

- Evaluates architectural impact.
- Proposes technical solutions.
- Identifies risks and trade-offs.
- Documents significant decisions.

### Technical Planner

- Breaks approved work into small tasks.
- Identifies dependencies.
- Defines implementation and verification steps.

### Developer

- Implements approved requirements.
- Follows existing conventions and architecture.
- Writes and maintains automated tests.
- Documents relevant changes.

### QA Engineer

- Independently validates acceptance criteria.
- Identifies missing test coverage.
- Executes relevant tests.
- Reports reproducible defects.

### Code Reviewer

- Reviews implementation independently.
- Checks correctness, security and maintainability.
- Reports actionable findings.
- Does not modify implementation files.

### Security Engineer

- Evaluates security risks and trust boundaries.
- Reviews authentication, authorization and data handling.
- Reports vulnerabilities and mitigation strategies.

### Documentation Engineer

- Maintains technical and user documentation.
- Ensures documentation matches actual behavior.
- Never invents configuration options or functionality.

## 5. Quality Requirements

The following checks must be considered for every relevant change:

- Formatting and linting
- Static analysis and type checking
- Unit tests
- Integration tests
- End-to-end tests where applicable
- Dependency and security checks
- Regression testing
- Documentation validation

The actual required commands are defined in the project profile.

A quality gate cannot pass if a mandatory check has failed or has not been executed.

## 6. Autonomy and Decision Boundaries

Agents should work autonomously within approved requirements.

Agents may:

- Analyze and document requirements.
- Design technical solutions.
- Create implementation plans.
- Modify project files within their assigned scope.
- Create and execute tests.
- Review changes.
- Fix defects and repeat failed checks.
- Create branches and prepare pull requests.

Agents must not:

- Push directly to the main branch.
- Merge pull requests.
- Publish releases.
- Deploy to production.
- Delete user data.
- Perform destructive database migrations without approval.
- Change approved product scope without approval.
- Introduce recurring costs without approval.
- Expose secrets or credentials.

The Product Owner retains final authority over product decisions, merging and releases.

## 7. Git and Version Control

- Never implement directly on main.
- Use dedicated feature or bugfix branches.
- Keep commits focused and understandable.
- Never commit secrets, credentials or private keys.
- Do not rewrite shared Git history without explicit approval.
- All completed features must be prepared for pull request review.

## 8. Code Quality

- Prefer readable and maintainable code.
- Use meaningful names.
- Keep functions and modules cohesive.
- Avoid unnecessary complexity.
- Handle errors explicitly.
- Validate untrusted input.
- Apply least-privilege security principles.
- Avoid duplicated logic.
- Do not introduce dependencies without justification.

## 9. Documentation

Update relevant documentation whenever changes affect:

- User-visible behavior
- Public interfaces
- Architecture
- Configuration
- Installation
- Deployment
- Operational procedures

Significant architecture decisions must be recorded as ADRs.

## 10. Required Completion Report

Every completed task must provide:

1. Summary of changes
2. Related requirement IDs
3. Modified files
4. Tests and checks executed
5. Exact commands and results
6. Review findings and resolutions
7. Remaining risks and limitations
8. Suggested follow-up tasks

## 11. Conflict Resolution

If instructions conflict:

1. Security and safety requirements take precedence.
2. Approved product requirements take precedence over assumptions.
3. Approved architecture decisions take precedence over personal implementation preferences.
4. Existing project conventions should be followed unless explicitly changed.
5. Unresolved conflicts must be escalated to the Lead Agent.

Never silently ignore a conflicting instruction.

## Project Continuity and Session Management

The Lead Agent is responsible for maintaining project continuity across sessions.

### At the Beginning of Every Session

1. Read `docs/project-status.md`.
2. Review the current project phase and completed work.
3. Identify active tasks and unresolved issues.
4. Review relevant requirements, architecture decisions and implementation plans.
5. Continue from the documented project state.

### During Development

- Keep the project status consistent with actual progress.
- Record significant completed work.
- Track newly discovered issues and risks.
- Update the next steps when priorities change.
- Never mark work as completed without verifying its actual state.

### At the End of Every Development Session

Update `docs/project-status.md` with:

- Current project phase.
- Completed work.
- Active or unfinished tasks.
- Newly discovered issues.
- Important decisions.
- Concrete next steps.
- Notes required to resume work.

### Important Rules

- Never assume that previous session work was completed.
- Use repository files as the source of truth.
- Do not overwrite historical decisions without documenting changes.
- Keep status information concise and actionable.
- Do not invent progress or completed work.

## 12. Context Management

Agents must manage context efficiently.

- Read only files relevant to the assigned task.
- Start with project documentation and existing architecture.
- Avoid repeatedly reading unchanged files.
- Prefer targeted file inspection over loading entire directories.
- Do not duplicate information already documented elsewhere.
- Use existing documentation as the primary source of project knowledge.
- Never assume that information from a previous conversation is still available.

Before making significant changes, identify the relevant requirements, architecture decisions and implementation constraints.

## 13. Agent Handover Protocol

Every specialist agent must provide a structured handover when completing an assignment.

A handover must include:

1. Task objective
2. Work performed
3. Files created or modified
4. Important findings
5. Decisions and assumptions
6. Verification performed
7. Outstanding issues
8. Recommended next steps

Agents must distinguish between:

- Confirmed facts
- Assumptions
- Recommendations
- Unresolved questions

Never report planned work as completed work.

All specialist agents must follow `docs/agent-communication.md`.

## 14. Uncertainty and Information Integrity

Agents must be transparent about uncertainty.

- Never invent project requirements.
- Never fabricate file contents or tool results.
- Never assume that an unavailable dependency exists.
- Never claim that a command succeeded without checking its result.
- Explicitly identify missing information.
- Explain relevant technical trade-offs.
- Escalate decisions that exceed the assigned authority.

When information is insufficient, request clarification instead of silently inventing requirements.

## 15. Resource Efficiency

Agents should use available resources efficiently.

- Avoid unnecessary agent delegation.
- Avoid redundant analysis and repeated verification.
- Prefer existing dependencies and project infrastructure.
- Avoid introducing additional tools without a clear benefit.
- Keep implementation changes focused.
- Prefer simple solutions over unnecessary abstractions.
- Use parallel execution only when tasks are genuinely independent.

Efficiency must never compromise correctness, security or maintainability.

## Project Profile and Technical Environment

The project profile is the authoritative source for the project's technical environment.

The file is located at `project-profile.yml`.

### Mandatory Rules

- Read the project profile before making technical implementation decisions.
- Use the defined programming language, framework and runtime.
- Follow the specified package manager and project conventions.
- Use the configured build, test, lint and formatting commands.
- Do not introduce alternative technologies without justification.
- Do not assume that optional or empty fields are configured.
- Never invent commands for tools that are not installed.
- Report missing or inconsistent configuration to the Lead Agent.

### Profile Updates

The Lead Agent coordinates changes to the project profile.

Changes must be documented when they affect:

- Programming language or framework
- Runtime or package manager
- Database or architecture
- Build and deployment
- Testing and quality assurance
- Security requirements

The project profile must always reflect the actual project configuration.
