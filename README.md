# In This Town: Nobody Likes Neymar... Except Me (Roblox Shorts, 1080x1920, 30 fps)

**Episode: Nobody Likes Neymar... Except Me (Spider-Man Kid POV)**

Included files:
- `film.js` — Upgraded 3D Roblox-style toon engine + 25 unobstructed shots synced to `LINES`:
  - **Realistic Spider-Man Kid (Miles Morales):** Matte-black woven Spider-Man mask with red-outlined animated white angular lenses, tilted navy flat-brim baseball cap, bright yellow Brazil #10 jersey with green V-neck/sleeve trim & chest crest over black red-webbed long sleeves, very baggy washed-black jeans, chunky black/white/red sneakers, and black gloved hands.
  - **Cast:** Kids in Argentina blue & Portugal red jerseys, Mayor in black suit & red sash, towering rival team defenders & goalkeeper, and the quiet hooded groundskeeper who pulls back his hood to reveal **Neymar** with a signed #10 jersey.
  - **Sets & VFX:** Bloxburg-style town park, night floodlit football stadium with goal net & crowd stands, animated soccer ball (elastico, rainbow flick, top-corner curl, no-look backheel pass), rainstorm, golden skill-move sparks, stadium floodlight beams, and confetti celebration.
- `script.json` — 25 narration lines matched word-for-word to `voiceover.mp3`.
- `voiceover.mp3` — Your uploaded ElevenLabs narration audio (~122.45s).
- `.github/workflows/render.yml` — Clean, validated GitHub Actions render workflow.
- `align_fallback.py`, `align.py`, `film-render.js`, `film.html`, `package.json`.

## Run in GitHub Actions
1. Upload all files from this zip to your GitHub repository (keep `.github/workflows/render.yml` at that exact path).
2. Go to **Actions -> Render Short -> Run workflow**.
   - Choose **`board`** first (~5 min) to preview all 25 shots in the `storyboard` artifact.
   - Choose **`full`** to render `final.mp4` (`final-short` artifact). Finished parts are automatically cached if a run times out.
