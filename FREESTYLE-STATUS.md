# Cyber Chess 4 — synchronized boards and Freestyle
Date: December 24, 2026

## Implementation
- Both the tabletop and carpet board use one match state and shared square coordinates.
- Desktop mouse and WebXR controller rays now target visible pieces and squares on either board. Pickup animates the selected replica; accepted legal moves update both, and illegal drops cancel.
- Both boards show the same legal destinations and selection. Tabletop controls and zoom remain separate.
- Players → Freestyle is the local shared four-side mode. Play Online → Freestyle starts immediately with no AI seats and supports up to 32 joined visitors. Every joined guest can submit a move for the active team, following the selected turn direction.
- Server validates current ply, membership, active side, legality, and game-over status. Simultaneous requests cannot both commit the same turn. Ordinary online 2–4-seat games retain their seat restrictions and remaining AI.
- No rule/AI algorithm, media, scene asset, or hosting configuration changes. Existing room storage remains in-memory and can be lost during a deploy or restart.

## Verification
- Client script and server syntax checks pass.
- `node --test tests/*.test.mjs` covers floor/table target mapping, drag/drop across boards, illegal drops, turn order and game-over guard; room API covers multiple visitors, shared state, illegal/wrong-team moves, simultaneous submissions, seated room and AI regression.
- Physical headset testing remains pending. Local Chromium executable is unavailable in the executor; browser smoke testing should be performed against the deployed site.
- Existing Render targets: cyber-chess-4 (static frontend), cyber-chess-4-rooms (room API). Check their live commits after publish.
