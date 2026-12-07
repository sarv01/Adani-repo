# Test dataset

Licensed photographs for trying the CircularNet pipeline against every category in
the Adani MSW workbook. Drag any file onto the GUI (`./cn gui`) and it shows what the
image should contain, whether the model got it right, and where the photo came from.

```bash
./cn evaluate            # judge every image, write outputs/eval/report.html
```

## Layout

`<GROUP>/<CATEGORY_CODE>/<CATEGORY_CODE>__NN.jpg` - the filename starts with the
Adani category the image was chosen to show; the GUI and `evaluate` read it from there.
`manifest.csv` records the source page, author, licence and description of each image.

## How much to trust the labels

Images were found by keyword search on Wikimedia Commons and then checked by eye.
The label is **image-level**: it says what the photo is *of*, not a box around each
object, so a photo of PET bottles may also contain a cap or a bag. Treat verdicts as
indicative. `visual_check` / `notes` in the manifest say what was and was not confirmed.

## Coverage

| Category | Workbook description | Model has a class | Images |
|---|---|---|---|
| `DRY_PAPER` | Newspaper, book pages, flyers, paper cups, paper plates | yes | 2 |
| `DRY_CARDBOARD` | Boxes, packaging material | yes | 5 |
| `DRY_RAGS` | Jute | yes | 3 |
| `DRY_RUBBER` | Tyres, machinery and vehicle rubber parts | yes | 5 |
| `DRY_WOOD` | Furniture parts, box supporters, wooden frames | yes | 3 |
| `DRY_CLOTHING` | Cloth materials | yes | 3 |
| `DRY_METALS` | Machinery parts | yes | 3 |
| `DRY_ALUMINIUM` | Tin cans, any machinery part | yes | 3 |
| `DRY_GLASS` | Glass bottles, window glass, broken glass | yes | 3 |
| `DRY_INERTS_RDF` | Inerts / RDF / mixed waste | yes | 5 |
| `DRY_SWEEPINGS` | Sweepings and inerts, road waste | **no** | 3 |
| `DRY_COVID_OTHER` | PPE kits, masks, face shield, gloves | **no** | 4 |
| `PLA_PET` | Soft drink bottles, furniture, carpet, paneling | yes | 4 |
| `PLA_HDPE` | High-density polyethylene | yes | 3 |
| `PLA_PVC` | Polyvinyl chloride | yes | 5 |
| `PLA_LDPE` | Low-density polyethylene | yes | 4 |
| `PLA_PP` | Auto parts, industrial fibres, food containers, dishware | yes | 2 |
| `PLA_PS` | Thermocol | yes | 5 |
| `PLA_OTHER` | Other plastics (O) | yes | 5 |
| `PLA_SUP` | SUP cutlery, tray, spoon, plate, ready-to-eat box | **no** | 3 |
| `PLA_MLP` | Multi-layered plastic | yes | 3 |
| `WET_FOOD` | Food waste | **no** | 3 |
| `WET_HORTICULTURE` | Grass, branches, leaves | **no** | 3 |
| `WET_OTHER` | Soiled tissues, paper towels | **no** | 3 |
| `SAN_SANITARY` | Sanitary waste | **no** | 3 |
| `SAN_OTHER` | Any other waste similar to sanitary waste | **no** | 3 |
| `SPC_PAINT_DRUMS` | Discarded paint drums | **no** | 4 |
| `SPC_CHEMICAL_CANS` | Pesticide / chemical cans | **no** | 2 |
| `SPC_CFL` | CFL / tube lights | yes | 4 |
| `SPC_MEDICINES` | Expired medicines | **no** | 4 |
| `SPC_THERMOMETERS` | Broken thermometers | **no** | 3 |
| `SPC_BATTERIES` | Batteries (non-IT) | yes | 3 |
| `SPC_SHARPS` | Used needles / sharps | **no** | 5 |
| `SPC_OTHER` | Any other security reject articles (SRA) | **no** | 4 |

## Licensing

Every image is from Wikimedia Commons under a free licence (CC BY, CC BY-SA, CC0 or
public domain); the exact licence and author are in `manifest.csv`. CC BY / BY-SA
require attribution if you redistribute the images, so keep the manifest with them.
