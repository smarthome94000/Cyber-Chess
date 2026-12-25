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
- Physical headset testing remains pending; the WebXR ray path shares the tested hit mapping.
- Live desktop browser: local Freestyle started with South; tabletop pawn drag advanced to West; Reset View exposed the floor board; selecting and moving a West floor pawn advanced to North; Board View confirmed both pawn movements persisted on the tabletop. Legal floor markers were visible.
- Live HTTPS room API health and full room regression suite passed, including concurrent conflicting moves, five visitors, guest move authorization, all four sides, and legacy 2-player/AI mode.

## Publication verified
- Source commit: 56b46ecd85c851c2c9f72d5e88e0e27431cc8622.
- Frontend deploy dep-dcmsk1cs728c73cb5jl0: live. Public HTML hash matches committed index.html.
- Room API deploy dep-dcmsk14s728c73cb5ir0: live; /healthz returned ok.
- Public game: https://cyber-chess-4.onrender.com/.
