# Cyber Chess 4 upgrade roadmap

Status: requirements checkpoint; implementation and testing pending. Preserve existing index.html and public Render deployment.

## First release
- Preserve original 3D room, VR, PC controls and AI.
- Verify existing four-AI-bot mode plays all teams automatically.
- Bishop: realistic boy figurine, original red/white outfit, circular crystal team-colored base; total height one-third of king. Meshy task 01a2a638-40a3-7497-ac6d-eb7828819f8d; inspect geometry before use.
- Queen: ornate armored queen with sword; total height 75% of king including base and crown. Meshy task 01a2a63e-a0b1-7646-8fb5-41fc5b9cdc07. Integration pending.
- Pawns on own home board: one square forward, sideways or forward diagonal, no backward moves. Center and opposing boards: move or capture one square in any of eight directions. No gaps or friendly captures; apply to all teams and AI.
- Floor and tabletop boards: both interactive in PC and VR, one authoritative match state, synchronized moves and captures.
- Test before publishing.

## Later online release
- Public no-sign-in rooms and shareable invitations; synchronized state.
- Watch-only four-bot mode and interactive community mode. In community mode any visitor can make one legal move for the active team; accept only one move per turn, then advance according to host-selected clockwise or counterclockwise rotation.
- Visitors can walk around the room and watch shared YouTube and Twitch playback. Host controls shared media and game settings; spectators cannot change them.
- In-world menu panel beside lower-right corner of TV, approximately half TV size, containing menu features. Preserve local navigation controls.
- Test simultaneous move submissions, reconnects, PC/VR interaction and shared playback before publishing.
