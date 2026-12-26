# Maverick City model drop zones

All shipped models belong here so the web build and Android offline bundle use the same files.

- `characters/`: Mael, pedestrians, shopkeepers, police. Keep humanoids rigged and use one shared skeleton when possible.
- `vehicles/`: civilian cars, police cruisers, vans, motorcycles.
- `city/`: modular storefronts, apartments, houses, facades, signs, street furniture.
- `interiors/`: apartment/store furniture, doors, counters, kitchen and bathroom sets.
- `props/`: bins, benches, traffic lights, poles, phones, bags, weapons and umbrellas.

## Import rules

1. Use glTF 2.0 binary `.glb`; pack textures into the file.
2. Normalize characters to 1.8 m, Y-up, ground-center pivot, facing -Z. For other assets preserve real-world scale and pass an explicit target height only when needed.
3. Prefer CC0. CC-BY is acceptable only with exact per-model creator/title/license/source attribution in `../CREDITS.json` and `../CREDITS.md`.
4. Never include NC, ND, unclear-license or non-commercial-only files.
5. Keep each model under 2–5 MB where practical; 512 px textures for ordinary props and 1024 px for hero/vehicle/building assets.
6. Keep the matching primitive fallback until the GLB is present and tested on WebGL and the Android offline build.

The loader is `../../city-models.js`. Its registry is `../../city-assets.json`. A source pack appearing in the registry means it has been reviewed as a candidate, **not** that its models have already been downloaded or imported.
