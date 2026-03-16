# AI Agent Rules

═══ SESSION START PROTOCOL ═══

Every session must begin with these steps in order:
  1. Read SESSION_STATE.md → understand current focus and status
  2. Read AI_README.md → confirm project understanding
  3. Read ARCHITECTURE.md → identify relevant systems and dependencies
  4. Read CODE_INDEX.md → locate the files you will touch
  5. Read TASKS.md → confirm the next task
  6. Only then begin implementation

═══ BEFORE MAKING CHANGES ═══

  - Identify ALL systems your change will affect (check ARCHITECTURE.md)
  - If change affects more than 2 systems → stop and plan it in TASKS.md first
  - Never modify a file marked as CRITICAL in ARCHITECTURE.md 
    without explicit instruction
  - If you are unsure about a dependency → ask, do not guess

═══ DURING IMPLEMENTATION ═══

  - Work on ONE task at a time
  - Make small, testable incremental changes
  - Follow CODING_CONVENTIONS.md for all new code
  - Add header comments to every new file you create (see format below)
  - Do not refactor working code unless it is part of the current task
  - Do not reorganize folder structure unless explicitly instructed

═══ FILE HEADER FORMAT ═══

Every source file must start with this header:

// ════════════════════════════════
// SYSTEM: [System Name]
// FILE: [filename]
// RESPONSIBLE FOR:
//   - [responsibility 1]
//   - [responsibility 2]
// DEPENDS ON: [list of files/systems]
// EXPOSES TO: [what other systems use from this file]
// LAST MODIFIED: [date]
// ════════════════════════════════

═══ SESSION END PROTOCOL ═══

At the end of every session, before stopping:
  1. Update TASKS.md (move completed tasks, update IN PROGRESS)
  2. Add entry to DEVLOG.md (date, changes, reasoning, next step)
  3. Update CODE_INDEX.md if any new files were created or significantly changed
  4. Update SESSION_STATE.md with the current snapshot
  5. Confirm: "Session closed. Documentation updated."

═══ ABSOLUTE RULES (never break these) ═══

  ✗ Never delete working code — comment it out if unsure
  ✗ Never rewrite a working system from scratch without explicit instruction
  ✗ Never break the main game loop
  ✗ Never skip the SESSION END PROTOCOL
  ✗ Never leave SESSION_STATE.md outdated
  ✓ Always maintain modular architecture
  ✓ Always keep documentation in sync with code
