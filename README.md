# Test plan

Before deploying each release:

- Confirm the HUD appears once after running the bookmarklet.
- Confirm re-running it does not duplicate timers, observers, listeners, or HUD.
- Confirm all four themes render.
- Confirm existing saved settings/session/timer/position remain intact.
- Export a backup, clear test data only, then restore and verify it.
- Test each form step on a non-production/test record where possible.
- Confirm no unexpected form submission occurs.
- Confirm the final build artifact can be copied into the bookmarklet workflow.
