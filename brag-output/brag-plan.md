# Brag Plan: Adani Waste Detection Model

## What is this app?
A mobile capture flow where an AI looks at a photo of waste and *suggests* one of 34 Adani categories, and the operator confirms or overrides it.

## The angle
Every AI launch video brags about accuracy. This one brags about restraint: the AI suggests, the human decides. The project's own panel says it "never selects anything by itself", and for 14 of the 34 categories it says nothing at all. The video is a quiet, honest product film built on that. It makes no accuracy claim, because the project's own test report does not support one (26% right on public photos).

## Hook (first 2-3 seconds)
Huge green "34" with "categories of waste." Then the question: "Which one is this?"

## Key moments (the middle)
- The phone arrives showing a conveyor photo. The status line reads "Checking the photo with AI… You can select a category now." Three detection boxes land one by one (solid green = suggested, dashed amber = low confidence), matching the app's colours.
- The "AI Suggested Category" card builds line by line: Cardboard & Cartons, DRY_CARDBOARD, "Confidence: 91% · Mapping: Full". A cursor taps "Confirm suggestion", which turns into "Suggestion selected ✓".
- The same panel on a different photo goes red: "RDF / Rejected — AI unable to separately classify this item". "Select the correct category from the full list below."

## Outro / punchline
Ground floods to the brand green. "The AI suggests. The operator decides."

## User flow worth showing
Photo taken → AI checks in the background (operator can already pick) → suggestion card → operator taps Confirm (or picks another / the AI declines) → the category is selected.

## Tone
- Preset: polished
- Creative direction: quiet, honest product film, with the confidence of a tool that admits what it doesn't know
- Interpretation: few scenes, long holds, one persistent phone on the stage, no jokes beyond the dry "Not sure? It says so."

## Format: landscape — 1920x1080
## Duration: 21 seconds

## Visual identity (from the project: mobile/src/features/capture/components/AiSuggestionPanel.tsx, detectionColours.ts)
- Background (stage): #FAFAFA (the app's neutral card colour); suggestion card #F0FDF4
- Accent: #15803D (suggested green); button done #166534
- Text: #171717 (title), #262626 (body)
- Reject: #B91C1C on #FEF2F2; low-confidence amber #B45309
- Display font: Outfit (stage headlines). UI font: Roboto (React Native / Android default). Code: JetBrains Mono (the app's monospace code line).
- Strongest visual element: the AI Suggested Category card with its green "Confirm suggestion" button.

## Share copy (draft)
We built the AI that suggests a category for 34 kinds of waste, then made it never pick one by itself. The operator confirms every entry.

## Audio direction
- Role: sparse professional accents over a warm bed
- Music: happy-beats-business-moves-vol-9 (114.84 BPM, bundled, CC BY 4.0)
- Music treatment: starts at 0:00 with a 0.5 s fade-in, sits under the UI at about 0.5 volume, and fades out over the last 1.5 s
- Music cue guidance: bundled preset read. Beat period is about 0.5226 s. Strong cues used: 4.23 s (phone enters), 8.44 s (suggestion card), 12.65 s (Confirm tap). Sequential windows: boxes on beats 5.28 / 5.80 / 6.34; card lines on 8.44 / 8.96 / 9.50 / 10.01.
- Audio-reactive treatment: subtle; the glow behind the phone breathes with the music's energy. No waveform visuals.
- SFX posture: sparse, motion-matched, low high-frequency-risk files
- Audio-coupled moments: phone entrance, detection boxes landing, card lines arriving, cursor tap on Confirm, the red card, the final line
- Restraint rule: no stings on text-only moments; nothing louder than the music bed except the Confirm tap

## Storyboard

### Scene 1 — Hook — 4.23s
Ground #FAFAFA. "34" in green, huge. "categories of waste." beside it. At about 2.1 s "Which one is this?" arrives (word by word, blur-in) and holds to the cut.
Sequential/interaction: none (two held lines; "34 categories of waste." about 1.7 s settled, "Which one is this?" about 1.7 s settled)
Audio intent: music fades in; one soft low note on "34"
Audio-coupled idea: none
Music: warm bed entering
Transition mood: soft → Scene 2 (the phone slides in on the cut at 4.23 s)

### Scene 2 — Photo and detections — 4.21s (4.23–8.44)
The phone slides in from the right with horizontal blur. The screen shows a conveyor photo and the status card "Checking the photo with AI… You can select a category now." Left copy: "Take the photo." then "The AI checks it in the background." Three detection boxes land on beats 5.28 / 5.80 / 6.34.
Sequential/interaction: yes — 3 boxes, one per beat (non-text accents)
Audio intent: gentle arrival, then a light tick per box
Audio-coupled idea: beat-grid box landings with soft ticks
Music: bed continues
Transition mood: clean → Scene 3

### Scene 3 — Suggest and confirm — 5.78s (8.44–14.22)
The status card is replaced by the suggestion card (beat-locked 8.44). Lines arrive in order: "AI SUGGESTED CATEGORY", "Cardboard & Cartons", "DRY_CARDBOARD", "Confidence: 91% · Mapping: Full", then the two buttons. Left copy: "It never selects anything by itself." (8.96–11.6), then after the tap "You confirm." A cursor moves to "Confirm suggestion" and taps at 12.65 (beat-locked); the button reads "Suggestion selected ✓".
Sequential/interaction: yes — card lines one by one; simulated tap
Audio intent: card slide, then a clean click and a soft bell on the tap
Audio-coupled idea: simulated click on beat 12.65
Music: bed continues
Transition mood: blur swap → Scene 4

### Scene 4 — The refusal — 3.69s (14.22–17.91)
The photo swaps to food scraps. The panel turns red: "RDF / Rejected — AI unable to separately classify this item" and "Select the correct category from the full list below." Left copy: "Not sure? It says so." then "14 categories it won't guess."
Sequential/interaction: none (the panel swaps in one move)
Audio intent: a soft low thud on the swap
Audio-coupled idea: none
Music: bed continues
Transition mood: colour flood → Scene 5

### Scene 5 — Punchline — 3.09s (17.91–21.0)
The phone exits. The ground floods to #15803D. "Adani Waste Detection Model" small, then "The AI suggests. The operator decides." held 2.5 s.
Sequential/interaction: none
Audio intent: music fades out under the held line; one low bell as the line lands
Audio-coupled idea: none
Music: fade out over the last 1.5 s
Transition mood: end

**Music mood for this video:** warm, restrained
**Audio summary:** a warm bed enters under the question, small ticks and one clean click carry the UI, one low bell lands the punchline, and the bed fades under it.

## Grounding
Every product claim is quoted from the project. Quotes come from AiSuggestionPanel.tsx. The 34 / 20 / 14 split and the category names come from shared/adani_class_mapping.json. The 91% example is the real cardboard.jpg result in docs/TEST_RESULTS_REPORT.md. Photos are drawn placeholders (no real site photos or personal data).
