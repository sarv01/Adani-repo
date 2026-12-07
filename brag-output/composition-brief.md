# Hyperframes Composition Brief: Adani Waste Detection Model

## Objective
Create a short launch-style brag video for the Adani Waste Detection Model: an AI that suggests one of 34 waste categories and always leaves the decision to the operator.

## Output
- Composition directory: `brag-output/composition/`
- Rendered video: `brag-output/brag.mp4`
- Format: landscape — 1920x1080
- Duration: 21 seconds

## Source Material
- Project root: /home/ubuntu/workspace/coe/Adani_Waste_Detection_Model
- Primary files read: circularnet/README.md, docs/FINAL_IMPLEMENTATION_REPORT.md, docs/TEST_RESULTS_REPORT.md, shared/adani_class_mapping.json, mobile/src/features/capture/components/AiSuggestionPanel.tsx, detectionColours.ts
- Product name: Adani Waste Detection Model
- Strongest claim: "It never selects anything by itself." (AiSuggestionPanel.tsx)
- Key UI moment to recreate: the "AI Suggested Category" card with "Confirm suggestion", and the red "RDF / Rejected" card
- Copy that must appear verbatim:
  - AI Suggested Category · Cardboard & Cartons · DRY_CARDBOARD · Confidence: 91% · Mapping: Full
  - Confirm suggestion → Suggestion selected ✓ · Select another category
  - Checking the photo with AI… You can select a category now.
  - RDF / Rejected — AI unable to separately classify this item
  - Select the correct category from the full list below.
  - "34", "20" and "14" must match the mapping file

## Creative Direction
- Tone preset: polished
- Creative direction: quiet, honest product film
- Interpretation: few scenes, long holds, one persistent phone, restraint over spectacle
- Angle: brag about restraint, not accuracy. The AI suggests, the operator decides. Never claim accuracy.
- Hook: huge green "34" + "categories of waste." then "Which one is this?"
- Outro / punchline: ground floods green; "The AI suggests. The operator decides." held 2.5 s
- Avoid: generic SaaS language, accuracy claims, abstract filler, real site photos or personal data

## Visual Identity
- Background: #FAFAFA; suggestion card #F0FDF4
- Text: #171717 / #262626
- Accent: #15803D (done #166534); reject #B91C1C on #FEF2F2; amber #B45309
- Display font: Outfit; UI font: Roboto; code: JetBrains Mono
- Visual references: AiSuggestionPanel styles (card radius 10, 1 px border, green primary button), detection colours (solid = suggested, dashed = not)

## Storyboard
Use `brag-plan.md` as the creative contract. Scene summary:
1. Hook — 4.23s — "34 categories of waste." / "Which one is this?"
2. Photo and detections — 4.21s — phone in at 4.23 (beat-locked); 3 boxes on beats 5.28/5.80/6.34; copy "Take the photo." / "The AI checks it in the background."
3. Suggest and confirm — 5.78s — suggestion card at 8.44 (beat-locked), lines on beats; copy "It never selects anything by itself." then "You confirm."; cursor tap at 12.65 (beat-locked)
4. The refusal — 3.69s — red RDF/Rejected panel on a food-scrap photo; copy "Not sure? It says so." / "14 categories it won't guess."
5. Punchline — 3.09s — green flood, "The AI suggests. The operator decides."

## Audio
- Audio role: sparse professional accents over a warm bed
- Audio arc: bed in under the question, ticks on boxes, clean click on Confirm, low bell on the punchline, fade out
- Music: happy-beats-business-moves-vol-9-by-ende-dot-app.mp3
- Music treatment: 0.5 s fade-in, about 0.5 volume under UI, 1.5 s fade-out at the end
- Music cue guidance: bundled preset `assets/music/cues/happy-beats-business-moves-vol-9-by-ende-dot-app.music-cues.json` (114.84 BPM). Strong cues 4.23 / 8.44 / 12.65.
- Audio-reactive treatment: subtle; glow behind the phone responds to RMS. No waveform visuals.
- Audio-coupled moments:
  - phone entrance 4.23 — soft impact
  - detection boxes 5.28/5.80/6.34 — light ticks
  - suggestion card lines 8.44–10.01 — card slide, then per-line accents
  - Confirm tap 12.65 — click + soft bell
  - red panel 14.22 — soft thud
  - punchline 18.4 — low bell
- SFX selection guidance: low high-frequency-risk files from `sfx-analysis.md`
- Exact SFX choice: chosen after the animation exists
- Audio files: copy into `composition/assets/`
- Credit: Music: Sascha Ende, ende.app (CC BY 4.0), written to credits.txt

## Hyperframes Instructions
Follow the Hyperframes skills (hyperframes, hyperframes-registry, media-use, hyperframes-cli). Skip the storyline, SPEC.md, usage, history, feedback and REVIEW.md steps. `hyperframes check` is the gate. Keep it local.
