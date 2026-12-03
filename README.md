RUN571 refines the GreenHaven device-unlock and transaction/withdrawal PIN entry experience. The device screen now uses a compact input with an icon-only eye control inside the field and concise copy. The shared six-digit transaction PIN field receives the same inline reveal treatment. Existing PIN policies and security boundaries are preserved.

See `docs/RUN571-PIN-ENTRY-UX-2026-12-03.md` and `docs/UPGRADE-WORKLOG-0.338.224.md`. RUN547 remains the accepted baseline; RUN571 is a review candidate only; production remains NOT APPROVED.

# GreenHaven GH-CONNECT — RUN571 device and transaction PIN entry UX

**Package:** `gh-connect@0.338.224`  
**Current source version:** `0.338.224`  
**Review candidate:** RUN571, derived from RUN570 (`0.338.223`)

Production status: **NOT APPROVED**. Focused PIN UX and security regression checks do not replace the required Node 24.15.0 build, full typecheck/lint, or live Testnet/device acceptance.
