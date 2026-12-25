# Cyber Chess 4 multiplayer release — December 24, 2026

Public game: https://cyber-chess-4.onrender.com/
Room API: https://cyber-chess-4-rooms.onrender.com/healthz

## Published
- Server commit ef482d96ab0b2d6f3df1f1fceeb58d2bdbe62ee8, Render service srv-dcmscsivcj2c73blhn2g, deploy dep-dcmscsqvcj2c73blhnsg live.
- Frontend commit 5f8e9e9c00307376e8fb628ae1affe221ab53226, Render static deploy dep-dcmsdtbtqb8s73b21thg live.
- Play Online menu, no-sign-in room creation, invitation links, 2–4 human seats with remaining AI, room chat UI.
- Server uses existing game rules and validates turn and ply. Original WebGL, room, VR and local game retained. Existing four-bot engine exposed in Players.

## Tests
- Local API: two separate guest keys, state equality after host move, wrong-seat and stale move rejection.
- Live browser: room created at the public game URL, invitation opened in separate guest tab, distinct South and West guest seats, South pawn moved, West browser observed turn and board update. West pawn moved, North and East AI took turns, host observed all four moves in history and South turn returned. Initial guest startup error corrected and re-deployed before this test.

## Limitations and next tests
- Free Render backend stores rooms in memory; restarts, idle shutdowns and redeploys can lose rooms. No persistent database yet.
- 3/4 human sessions, long-running reconnect, chat, four-bot-only mode, headset/VR, full games and load/security testing remain unverified.
- Shared TV, spectator/community controls, synchronized floor-board interaction and other roadmap additions are separate pending work. Voice chat was not present in the original offline export; not implemented here.
