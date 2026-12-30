# Maverick City 33.3 — enclosed interiors and residential life

This release replaces open-top active floor geometry with a sealed room envelope and indoor camera limits. It retains the real-world entrance and floor transition workflow rather than making other stories or combat systems a new project.

- Seeded physical floor plans depend on building identity and floor index, keeping corridors, suite/room partitions and furnishings reproducible. Ground-floor landmarks remain mission-compatible; occupied upper levels are streamed as needed. Elevators use the same building and floor IDs; old upper-floor saves try to restore to a safe walkable point.
- Resident household assignments map to real numbered apartment units. Nearby friends can choose home or public meetups. A meetup completes only when both residents arrive at the same destination, with observed movement and persistent task state. Offscreen behavior is bounded and never asserts a completed visit from the clock alone.
- A pocket lighter is sold at the gas station for $3 in game currency. Nearby fictional NPCs asking for a light can receive the inventory item once; buying respects pocket capacity and gifting removes one item.
- Release includes offline cache refresh and manifest regeneration. No other game was intentionally redesigned. Physical device installation and performance on older phones are separate validation tasks.
