# Accessibility Report

> **Cập nhật:** 21/12/2026 · **Phase:** 08 · **Chế độ:** AUDIT

## 1. Static controls that are present

| Area | Evidence | Status |
|---|---|---|
| PIN | Native labels wrap inputs; `aria-describedby="pin-hint"`; `role="alert"` for errors | PASS static |
| Event/Task forms | Most fields use generated `id` + `htmlFor`; dialogs have `role=dialog`, `aria-modal`, `aria-labelledby` | PASS static |
| Dialog keyboard | `useDialogA11y.ts` traps Tab, handles Esc and restores opener; native `Modal` uses `<dialog>` | PASS static; browser NOT TESTED |
| Search/header controls | Search has accessible label; icon-only buttons mostly have `aria-label`; online indicator is `role=status` | PASS static |
| Calendar grid | Scroll regions have labels; day buttons/events have names; toolbar has tablist/tab roles | PASS static; screen reader NOT TESTED |
| Reduced motion | `src/index.css:110-118` reduces transition/animation and disables smooth scroll | PASS static |
| Focus indicator | `:focus-visible` outline in `src/index.css:38-42` | PASS static |
| Touch target | `icon-btn` 32px default and 44px on coarse pointer; main controls use 40/44/56px classes | PASS static; device NOT TESTED |

## 2. Finding

### QA-016 — Medium — mobile drawer has no focus entry/trap contract

- **Evidence:** `src/components/Sidebar.tsx:119-135` renders a fixed drawer and overlay; the wrapper uses `inert={!open}` for its own subtree, but the drawer has no `role="dialog"`, `aria-modal`, focus-on-open, focus trap, or focus restoration hook. The only effect at lines 75–90 listens for Escape.
- **Condition:** Open the drawer at a narrow viewport, then navigate with Tab/Shift+Tab.
- **Impact:** Keyboard/screen-reader focus can remain in or move to header/content controls outside the open mobile drawer; users may not know the navigation context or how to return focus. The overlay is `aria-hidden`, so it does not provide a name/state.
- **Safe repro:** Static DOM review or disposable browser: open drawer, record `document.activeElement`, press Tab through controls; no user data or network needed. Runtime execution is `NOT TESTED` because E2E hung.
- **Mitigation:** Give the mobile drawer dialog/navigation semantics as appropriate, move focus to its heading/close button on open, trap focus while modal drawer is open, restore opener on close, and keep desktop sidebar non-modal.
- **Status:** Open; tracked in `QA/04-ISSUE-TRACKER.md`.

## 3. Additional limitations

- `CalendarToolbar` uses `role="tablist"`/`role="tab"` but no completed screen-reader run verifies selected announcement or associated panel.
- `RecurrenceCustomDialog` and `ActivityWorkspace` use label wrapping, which is valid HTML, but no accessibility engine checked the rendered accessible name.
- Contrast was not independently measured in this phase. `design:lint` only reports token warnings; DESIGN.md documents most contrast pairs but not a runtime theme audit.
- Text zoom, forced colors, screen reader, keyboard-only and reduced-motion runtime behavior are **NOT TESTED**.

## 4. No findings added for static positives

The absence of `dangerouslySetInnerHTML`/`innerHTML`, dialog labels, and cleanup was confirmed by static search. These are controls, not proof of WCAG conformance. QA-006 (missing PWA icons) and QA-013 (PIN threat model) are tracked elsewhere and not duplicated.

## 5. Definition of Done

- Main accessibility surfaces reviewed: **PASS** static scope.
- Specific accessibility issue with evidence/repro/mitigation: **PASS** QA-016.
- Keyboard, screen reader, contrast and text scaling runtime: **NOT TESTED**.
- Reduced motion and semantic/control inventory recorded: **PASS**.
