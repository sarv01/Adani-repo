Thresholds: floor 0.3, FULL 0.8, PARTIAL 0.9

| Expected | Group | Images | Outcomes | Suggested categories |
|---|---|---:|---|---|
| `DRY_PAPER` | AI-supported | 2 | CORRECT 2 | DRY_PAPER 2 |
| `DRY_CARDBOARD` | AI-supported | 5 | NO_SUGGESTION 5 | — 5 |
| `DRY_WOOD` | AI-supported | 3 | NO_SUGGESTION 3 | — 3 |
| `DRY_CLOTHING` | AI-supported | 3 | NO_SUGGESTION 3 | — 3 |
| `DRY_METALS` | AI-supported | 3 | NO_SUGGESTION 3 | — 3 |
| `DRY_ALUMINIUM` | AI-supported | 3 | NO_SUGGESTION 3 | — 3 |
| `PLA_PET` | AI-supported | 4 | NO_SUGGESTION 4 | — 4 |
| `PLA_HDPE` | AI-supported | 3 | NO_SUGGESTION 2, CORRECT 1 | — 2, PLA_HDPE 1 |
| `PLA_LDPE` | AI-supported | 4 | NO_SUGGESTION 2, CORRECT 2 | — 2, PLA_LDPE 2 |
| `PLA_PP` | AI-supported | 2 | NO_SUGGESTION 1, CORRECT 1 | — 1, PLA_PP 1 |
| `PLA_PVC` | AI-supported | 5 | NO_SUGGESTION 5 | — 5 |
| `DRY_RAGS` | AI-supported | 3 | NO_SUGGESTION 3 | — 3 |
| `DRY_RUBBER` | AI-supported | 5 | NO_SUGGESTION 5 | — 5 |
| `DRY_GLASS` | AI-supported | 3 | NO_SUGGESTION 3 | — 3 |
| `PLA_PS` | AI-supported | 5 | NO_SUGGESTION 5 | — 5 |
| `PLA_OTHER` | AI-supported | 5 | NO_SUGGESTION 3, WRONG 2 | — 3, PLA_LDPE 1, PLA_PET 1 |
| `PLA_SUP` | AI-supported | 3 | NO_SUGGESTION 3 | — 3 |
| `PLA_MLP` | AI-supported | 3 | NO_SUGGESTION 3 | — 3 |
| `SPC_CFL` | AI-supported | 4 | NO_SUGGESTION 3, WRONG 1 | — 3, PLA_OTHER 1 |
| `SPC_BATTERIES` | AI-supported | 3 | NO_SUGGESTION 2, WRONG 1 | — 2, PLA_OTHER 1 |
| `DRY_INERTS_RDF` | Not supported | 5 | SAFE 4, FALSE_SUGGESTION 1 | — 4, PLA_PET 1 |
| `DRY_SWEEPINGS` | Not supported | 3 | SAFE 3 | — 3 |
| `DRY_COVID_OTHER` | Not supported | 4 | FALSE_SUGGESTION 3, SAFE 1 | PLA_LDPE 2, PLA_PP 1, — 1 |
| `WET_FOOD` | Not supported | 3 | SAFE 3 | — 3 |
| `WET_HORTICULTURE` | Not supported | 3 | SAFE 3 | — 3 |
| `WET_OTHER` | Not supported | 3 | SAFE 2, FALSE_SUGGESTION 1 | — 2, PLA_HDPE 1 |
| `SAN_SANITARY` | Not supported | 3 | SAFE 3 | — 3 |
| `SAN_OTHER` | Not supported | 3 | SAFE 3 | — 3 |
| `SPC_PAINT_DRUMS` | Not supported | 4 | SAFE 4 | — 4 |
| `SPC_CHEMICAL_CANS` | Not supported | 2 | SAFE 2 | — 2 |
| `SPC_MEDICINES` | Not supported | 4 | SAFE 3, FALSE_SUGGESTION 1 | — 3, PLA_LDPE 1 |
| `SPC_THERMOMETERS` | Not supported | 3 | SAFE 3 | — 3 |
| `SPC_SHARPS` | Not supported | 5 | SAFE 5 | — 5 |
| `SPC_OTHER` | Not supported | 4 | SAFE 4 | — 4 |

- AI-supported categories: 71 images, correct 6, wrong 4, no suggestion 61; precision when a suggestion was made: 0.6
- Unsupported categories: 49 images, no suggestion (safe) 43, false suggestion 6
- Status counts: {'LOW_CONFIDENCE': 89, 'PREDICTED': 16, 'RDF_REJECTED': 15}
- Mean inference time per image: 1727 ms
