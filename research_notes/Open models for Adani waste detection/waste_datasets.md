# Public image datasets for waste categories CircularNet does not cover (with a focus on commercial-use licences)

Scope note: findings come from about 20 searches and page fetches made on 2026-12-03. Where a licence comes from a secondary aggregator (the AgaMiko waste-datasets-review list, the WasteBench README, or a search snippet) and not from the dataset's own page, this is flagged. Licence statements below are research findings, not legal advice. Before commercial use, the licence on the primary page (Zenodo, Mendeley, Kaggle, GitHub LICENSE file) must be re-checked.

Legend: **COMM-OK** = licence as found permits commercial use (CC0, CC BY, CC BY-SA, MIT, Apache, ODbL). **NC** = non-commercial only. **UNCLEAR** = no licence found, sources conflict, or scraped images.

---

## Q1. General waste datasets: what they contain and which licences permit commercial use

### Takeaway
Of the well-known general waste sets, these carry commercial-compatible licences: RealWaste (CC BY 4.0, landfill), TACO (CC BY 4.0 on Zenodo, MIT in the GitHub repo), TrashNet (MIT), MJU-Waste (MIT), Garbage Dataset V2 (MIT), Drinking Waste (CC0), UAVVaste (Apache 2.0), PlastOPol (CC BY 4.0), SortWaste (CC BY 4.0), CODD (CC BY 4.0) and WaRP-D (CC0, per WasteBench only). These are non-commercial: ZeroWaste (CC BY-NC 4.0), BePLi v2 (CC BY-NC-SA) and the Cigarette-butt set. TrashBox, Waste Pictures, DeepSeaWaste, Open Litter Map images and the full WaRP have unclear or conflicting licences. The 12-class Kaggle Garbage Classification set is ODbL for the database, but its contents stay "© Original Authors" and are mostly web-scraped, so its rights are effectively unclear.

### Cited Findings

**Catalogue (general waste)**

| Dataset | Content / classes | Images | Annotation | Setting | Licence (as found) | Commercial? | Download | Relevance to missing / weak categories |
|---|---|---|---|---|---|---|---|---|
| TACO | 28 categories (60 subcategories), litter | 1,500 | Segmentation masks (COCO) | Streets and outdoors ("wild") | MIT in aggregator and GitHub repo; CC BY 4.0 on Zenodo DOI 10.5281/zenodo.3587843 per WasteBench | COMM-OK, but the image-level rights are not stated in the repo (see Gaps) | github.com/pedropro/TACO, tacodataset.org | Weak classes: glass, metals, cardboard, single-use plastic, polystyrene (Styrofoam), cigarettes. Ground-level litter photos are close to the phone-at-site domain. |
| ZeroWaste-f (v1) | 4 classes (cardboard, soft plastic, rigid plastic, metal) | 4,503 labelled, plus 6,212 unlabelled and 1,410 weakly labelled | Instance segmentation / detection | Recycling-plant conveyor | CC BY-NC 4.0 | **NC** | github.com/dbash/zerowaste; doi 10.5281/zenodo.6412647 | Cardboard and metals, but on a conveyor (the same domain CircularNet already covers) |
| TrashNet | 6 classes (glass, paper, cardboard, plastic, metal, trash) | 2,527 | Image-level | Plain background | MIT | COMM-OK | github.com/garythung/trashnet | Weak: glass, cardboard, metal. Studio domain. |
| MJU-Waste v1.0 | 1 class (waste object held in hand) | 2,475 | Segmentation (RGB-D) | Indoor, plain background | MIT | COMM-OK | github.com/realwecan/mju-waste | Low. Class-agnostic objectness only. |
| RealWaste | Cardboard 461, Food Organics 411, Glass 420, Metal 790, Miscellaneous Trash 495, Paper 500, Plastic 921, Textile Trash 318, Vegetation 436 | 4,752 | Image-level | "captured at the point of reception in a landfill environment" | CC BY 4.0 | COMM-OK | archive.ics.uci.edu/dataset/908/realwaste | **Food waste, horticulture (Vegetation)**, mixed/misc, glass, metal, cardboard. Most relevant commercial general set. |
| Garbage Dataset V2 (sumn2u) | 10 classes | 19,762 | Image-level | Household, plain background | MIT | COMM-OK | kaggle.com/datasets/sumn2u/garbage-classification-v2 | Weak: glass, metal, cardboard; check the class list for battery and biological |
| Garbage Classification (12 classes, mostafaabla) | 12 household classes incl. battery (945), biological (985), clothes (~5,325), shoes (~1,977), glass variants, cardboard, metal, paper, plastic, trash | ~15,150 | Image-level | Mostly web-scraped; clothes taken from another Kaggle clothing set | "Open Database" licence for the database, "Contents: © Original Authors" | **UNCLEAR** for the images (ODbL covers the database only) | kaggle.com/datasets/mostafaabla/garbage-classification | Battery, biological (food waste), glass. A community "ENHANCED" label-correction fork exists (huberthamelin). |
| Drinking Waste Classification | 4 classes (Al cans, glass bottles, PET bottles, HDPE milk bottles) | 9,640 | Detection | Plain background | CC0 | COMM-OK | kaggle.com/arkadiyhacks/drinking-waste-classification | Glass, metal, single-use plastic. Studio domain. |
| UAVVaste | 1 class (litter) | 772 | Segmentation | Drone | Apache 2.0 | COMM-OK | github.com/PUTvision/UAVVaste | Low (aerial view) |
| PlastOPol | 1 class (litter) | 2,418 | Detection | Streets and outdoors | CC BY 4.0 | COMM-OK | zenodo.org/records/5829156 | Generic litter objectness on the ground |
| pLitterStreet | litter | >13,000 | Detection (COCO) | Streets | CC BY 4.0 | COMM-OK | doi 10.5281/zenodo.8288500 | Street litter, mixed waste |
| Waste Pictures (wangziang) | 34 classes | ~24,000 | Image-level | Web images | Unknown | **UNCLEAR** | kaggle.com/wangziang/waste-pictures | Wide class coverage, but scraped |
| DeepSeaWaste | 5 classes | 3,055 | Image-level | Underwater | Unknown | **UNCLEAR** | kaggle.com/henryhaefliger/deepseawaste | Not relevant (underwater) |
| Open Litter Map | 11 categories (187 subcategories) | >100k | Multi-label tags per photo (geotagged citizen phone photos) | Streets and outdoors, phone | Data stated by the founder to be under ODbL since 2017; no image licence found | **UNCLEAR** for the images | openlittermap.com | Phone photos in the wild. Tags include PPE (masks, gloves), smoking, food, and more. Good for weak supervision if the rights are cleared. |
| TrashBox | 7 classes (25 subclasses): medical waste (syringes, surgical gloves, surgical masks, medicines; 2,010 images), e-waste (chips, laptops/phones, appliances, cables; 2,883 images), plus plastic, paper, cardboard, glass, metal | 17,785 | Image-level, with some detection | Web-scraped | IEEE DataPort says CC BY 4.0; ResearchGate says CC BY-ND; the aggregator says "?" | **UNCLEAR** (conflicting, and the images are scraped) | github.com/nikhilvenkatkumsetty/TrashBox; ieee-dataport.org/documents/trashbox | **COVID/PPE, medicines, syringes**, e-waste |
| WaRP | 28 classes (bottles, cardboard, detergents, canisters, cans) | 2,974 detection, 10,406 classification crops, 112 segmentation | Boxes / image-level / weak masks | Recycling-plant conveyor | Full set: "?" in the aggregator. WaRP-D (Kaggle mirror): CC0 per WasteBench. | UNCLEAR (check the Kaggle mirror) | github.com/AIRI-Institute/WaRP; kaggle.com/datasets/parohod/warp-waste-recycling-plant-dataset | Conveyor domain; adds little beyond CircularNet |
| SortWaste | industrial sorting | 5,261 | Detection (dense) | Industrial conveyor | CC BY 4.0 | COMM-OK | sortwaste.di.ubi.pt | Conveyor domain |
| SpectralWaste | 6 classes | 852 | Instance segmentation | Recycling plant | CC BY 4.0 | COMM-OK | zenodo.org/records/10880544 | Conveyor domain |
| Waste Classification data / v2 (techsash, sapal6) | 2 classes (organic/recyclable); v2 has 3 | ~25,000 / ~27,500 | Image-level | Web images | CC BY-SA 4.0 (as uploaded) | Licence allows it (share-alike), but the images are web-scraped, so **UNCLEAR** provenance | kaggle.com/techsash/waste-classification-data; kaggle.com/sapal6/waste-classification-data-v2 | Organic vs. recyclable (food waste coarse label) |
| spotgarbage GINI | 3 classes (garbage / not) | ~2,400 | Image-level | Web images (Bing), from an Indian project | CC0 (Kaggle mirror) | COMM-OK on paper; scraped images | github.com/spotgarbage/spotgarbage-GINI; kaggle.com/apremeyan/garbage | Garbage-pile presence, Indian context |
| Domestic Trash Dataset (DataCluster Labs) | 10 classes | >9,000 | Classification / detection | Streets, Indian vendor | Sample only; full access commercial (contact vendor) | Paid commercial licence | github.com/datacluster-labs/Domestic-Trash-Dataset; kaggle.com/datasets/dataclusterlabs/domestic-trash-garbage-dataset | Indian phone photos. A purchase option. |
| Cigarette butts | 1 class | 2,200 | Detection | Synthetic | "Non-Commercial, Educational" | **NC** | immersivelimit.com | Low |
| BePLi v2 | 13 classes | 3,722 | Instance segmentation | Beaches | CC BY-NC-SA 4.0 | **NC** | doi 10.17882/96963 | Low |
| CODD (Construction & Demolition) | 10 C&D classes | 3,129 | Detection / instance segmentation (VOC) | C&D recycling plant | CC BY 4.0 | COMM-OK | data.mendeley.com/datasets/wds85kt64j/3 | **Inerts / C&D debris, wood, metals** |

Sources for the table:
- Licences, counts and links for TACO, UAVVaste, TrashNet, Waste Classification v1/v2, Open Litter Map, Drinking Waste, waste_pictures, GINI, DeepSeaWaste, MJU-Waste, Domestic Trash, Cigarette butts, TrashBox, Garbage V2, RealWaste, ZeroWaste, BePLi, PlastOPol, pLitterStreet, WaRP, CODD, SpectralWaste — [AgaMiko waste-datasets-review README](https://github.com/AgaMiko/waste-datasets-review/blob/main/README.md)
- TACO is CC BY 4.0 on Zenodo; WaRP-D is CC0; SortWaste is CC BY 4.0; ZeroWaste-f is CC BY-NC 4.0 and "for non-commercial use only" — [WasteBench README](https://github.com/Bekhouche/WasteBench)
- The TACO GitHub repo lists an MIT licence, and the README does not separately address the image or annotation rights. The repo says the dataset is "still relatively small" and that "most of the original classes of TACO have very few annotations." — [TACO GitHub](https://github.com/pedropro/TACO)
- The TACO licence conflict (MIT vs CC BY 4.0) and the note that TACO "requir[es] acknowledgment of original image sources" — [GlobalWasteData arXiv 2602.07463](https://arxiv.org/html/2602.07463)
- RealWaste: 4,752 images, the 9 class counts above, landfill setting, CC BY 4.0 — [UCI ML Repository](https://archive.ics.uci.edu/dataset/908/realwaste)
- Garbage Classification 12-class: ~15,150 images; ODbL with contents © original authors; clothes and shoes mostly from another Kaggle clothing set plus web scraping — [Kaggle mostafaabla](https://www.kaggle.com/datasets/mostafaabla/garbage-classification) (via search snippet); label-corrected fork — [Kaggle ENHANCED](https://www.kaggle.com/datasets/huberthamelin/garbage-classification-labels-corrections/data)
- TrashBox: 17,785 images, 7 classes, CC BY on IEEE DataPort — [IEEE DataPort](https://ieee-dataport.org/documents/trashbox); CC BY-ND listing — [ResearchGate](https://www.researchgate.net/publication/360536318_TrashBox_Trash_Detection_and_Classification_using_Quantum_Transfer_Learning); TrashBox medical images are "from the web" — [BanglaWaste-23 paper, arXiv 2611.30911](https://arxiv.org/html/2611.30911)
- Open Litter Map data under ODbL since 2017 — [opensource.com interview](https://opensource.com/article/21/1/openlittermap); no licence terms were stated in 2017 — [OSM legal-talk](https://lists.openstreetmap.org/pipermail/legal-talk/2017-June/008626.html)
- DataCluster Labs: 9,000+ images, full access requires contacting the vendor — [Kaggle DataCluster](https://www.kaggle.com/datasets/dataclusterlabs/domestic-trash-garbage-dataset)

### Inferences
- For a commercial Adani product, the "clean" general-purpose core is RealWaste, TACO (annotations), TrashNet, Garbage V2, Drinking Waste, PlastOPol, pLitterStreet and CODD. Of these, only RealWaste (landfill), TACO, PlastOPol and pLitterStreet (ground/street) resemble the "piles, bins, bags, ground" phone domain.
- ZeroWaste, WaRP, SortWaste and SpectralWaste are conveyor datasets. They add little beyond CircularNet's own domain, and ZeroWaste is NC in any case.
- CC BY licences require attribution. CC BY-SA (Waste Classification v1/v2) adds share-alike obligations on redistributed adaptations of the dataset. Trained weights are usually argued not to be adaptations, but this is legally unsettled.

### Gaps
- **ZeroWaste v2**: I found no primary page giving a licence for a "v2" (ZeroWaste-s or ZeroWasteAug). Assume it is also CC BY-NC unless shown otherwise.
- **CompostNet**: no licence or details were retrieved in this session.
- **TACO image rights**: the images were contributed or crowd-sourced, and their individual licences were not verified from a primary page.
- **WaRP full-set licence**: not confirmed on the AIRI GitHub page.
- **Garbage V2 class list**: not fetched, so its inclusion of battery, biological, shoes and so on is unverified.

---

## Q2. Datasets for the 14 missing categories (medical/sharps, COVID PPE, sanitary, food, horticulture, C&D/inerts, hazardous, e-waste/battery/CFL)

### Takeaway
Public data exists, roughly in order of availability, for food waste, horticulture (RealWaste "Vegetation"), C&D/inerts (CODD, CC BY 4.0), e-waste and batteries (ETID CC BY 4.0, RecyBat24 CC BY 4.0, Roboflow CFL/tube-lamp sets), masks/gloves/syringes/medicine packs (MaskNet, BanglaWaste-23 NC, Medical-Waste-4.0, Roboflow biomedical sets) and diapers (one Roboflow set). I found **no public dataset** for discarded paint drums, pesticide or chemical cans, broken mercury thermometers, needles shown separately from syringes, floor sweepings (dust/sand), or sanitary pads in waste context (apart from a tiny Kaggle prototype). These categories will need in-house collection at Adani sites.

### Cited Findings

**Medical / biomedical / sharps / expired medicines**
- **BanglaWaste-23**: 4,160 smartphone images of 172 physical objects in 23 classes. The 4 medical classes total 781 images: medicine blister pack, saline infusion set, syringe, used cotton wool. There are also 14 food/plant-waste classes (2,412 images, e.g. banana peel, potato peel, eggshell) and 5 household classes. Medical items were collected at Hasan General Hospital, Thakurgaon, Bangladesh, and household items in Saidpur. Shot on Samsung M31/M32, Redmi Note 11 and vivo Y20i phones, almost all indoors. **Licence CC BY-NC 4.0 (NC)**. Zenodo 10.5281/zenodo.23694940 is restricted during peer review. Code at github.com/saadbaust/BanglaWaste-23. — [arXiv 2611.30911](https://arxiv.org/html/2611.30911)
- The same paper notes that **needles appear in none** of the cited datasets (Zhou et al. 2022, Medical Waste 4.0, BDWaste, TrashBox, TrashNeXt) — [arXiv 2611.30911](https://arxiv.org/html/2611.30911)
- **Zhou et al. (2022)** medical waste: 3,480 images, 8 medical classes, hospital setting, China; licence not stated — [arXiv 2611.30911](https://arxiv.org/html/2611.30911)
- **Medical-Waste-4.0**: 13 classes per the aggregator, more than 1,400 images per BanglaWaste paper ("7 classes of new, unused medical items"), plain background, includes several glove types; licence "Other (open)" per aggregator — [AgaMiko review](https://github.com/AgaMiko/waste-datasets-review/blob/main/README.md); [arXiv 2611.30911](https://arxiv.org/html/2611.30911). The class counts conflict (13 vs 7). The items are unused (domain gap).
- **TrashNeXt (2025)**: 23,625 images, with medical images merged from public sets; licence not stated — [arXiv 2611.30911](https://arxiv.org/html/2611.30911)
- **Roboflow "Biomedical Waste Detection" v3**: ~5,319 images with gloves, masks and used syringes, CC BY 4.0, per a GitHub project — [Karthikeyantv7/BiomedicalwasteAI](https://github.com/Karthikeyantv7/BiomedicalwasteAI) (secondary; the Roboflow page was not opened)
- **Roboflow "medical waste 1"**: 269 images, CC BY 4.0 — [Roboflow Universe](https://universe.roboflow.com/medical-waste-recognition/medical-waste-1)
- **Roboflow "Pharmaceutical & Biomedical Waste"**: Public Domain (CC0) — [Roboflow Universe](https://universe.roboflow.com/medical-waste-disposal/pharmaceutical-biomedical-waste)
- **Nepal health-care-waste classification** aligned to Nepal's bin-colour guidelines (South Asian context). Dataset licence not retrieved. — [arXiv 2508.07450](https://arxiv.org/pdf/2508.07450)
- **CPPE-5**: medical PPE worn by people in clinical scenes, not discarded waste, so a weaker fit — [arXiv 2112.09569](https://arxiv.org/pdf/2112.09569)

**COVID waste (masks, gloves, PPE)**
- **MaskNet**: ~1,058 images of littered face masks in streets, buildings and parks, resized to 540×720, paired with the LitterNet detector — [GitHub Tenebris97/MaskNet](https://github.com/Tenebris97/MaskNet); [PMC8721641](https://pmc.ncbi.nlm.nih.gov/articles/PMC8721641/). Licence not verified.
- Roboflow litter and waste sets with "Face Mask" or "rubber gloves" classes exist (one has ~8,100 images). Quality varies. — [Roboflow face-mask search](https://universe.roboflow.com/search?q=class%3A%22face-mask%22)
- TrashBox medical class (surgical masks and gloves) — see Q1 (UNCLEAR licence)
- BDWaste (Dhaka) includes gloves, masks and empty medicine packets from roadsides and dustbins — [arXiv 2611.30911](https://arxiv.org/html/2611.30911)

**Sanitary waste (pads, diapers)**
- **Roboflow "Waste Segregation"** (yolov5-6agzx): ~5.6k images, detection, classes include "diaper" and "napkin", CC BY 4.0 — [Roboflow Universe](https://universe.roboflow.com/yolov5-6agzx/waste-segregation-rbick) (via search snippet)
- **Kaggle "Sanitary Pad Dataset (Conveyor Belt)"**: 2 classes (wrapped / open pad), 224×224, college prototype, licence not checked — [Kaggle](https://www.kaggle.com/datasets/manavdoshi252/sanitary-pad-dataset-conveyor-belt)
- Other Roboflow sets have "diaper" classes — [Roboflow diaper search](https://universe.roboflow.com/search?q=class%3Adiaper)

**Food waste / other wet waste**
- **RealWaste "Food Organics"**: 411 images, landfill, CC BY 4.0 — [UCI](https://archive.ics.uci.edu/dataset/908/realwaste)
- **Kitchen Food Waste Image Segmentation**: 3,128 images with masks for 19 categories (compost-nutrient focus). The journal article is CC BY; the dataset licence is unconfirmed. — [arXiv 2401.15175](https://arxiv.org/abs/2401.15175)
- **Voxel51/food-waste-dataset** (Hugging Face): segmentation, card says MIT — [HF](https://huggingface.co/datasets/Voxel51/food-waste-dataset)
- **AI-ServicesBB food-waste-dataset**: plate photos with per-ingredient leftover weights, CC BY 4.0 — via search snippet; see [aihpi/pilotproject-food-waste](https://github.com/aihpi/pilotproject-food-waste)
- **FLIC**: canteen food leftovers (MDPI Applied Sciences); licence not retrieved — [doi 10.3390/app16115465](https://doi.org/10.3390/app16115465)
- **Roboflow "Food Wastage" instance segmentation**: CC BY 4.0 — [Roboflow](https://universe.roboflow.com/segmentation-o82x0/food-wastage). **"Food Waste & Leftover Detection"**: 113 images, CC BY 4.0 — [Roboflow](https://universe.roboflow.com/r-ajay-pandi/food-waste-leftover-detection/dataset/1)
- **"An image dataset for food waste in Bangladesh"** (Mendeley); licence not retrieved — [Mendeley w68f9w6jmm](https://data.mendeley.com/datasets/w68f9w6jmm)
- Kaggle 12-class "biological" class (985 images, scraped) — see Q1

**Horticulture / garden waste**
- RealWaste "Vegetation": 436 images, landfill, CC BY 4.0 — [UCI](https://archive.ics.uci.edu/dataset/908/realwaste)
- BanglaWaste-23 food and plant classes (NC) — [arXiv 2611.30911](https://arxiv.org/html/2611.30911)

**Inerts / C&D / floor sweepings**
- **CODD**: 3,129 images, 10 C&D classes, boxes and instance masks (VOC), CC BY 4.0 — [AgaMiko review](https://github.com/AgaMiko/waste-datasets-review/blob/main/README.md); [Mendeley wds85kt64j](https://data.mendeley.com/datasets/wds85kt64j/3)
- No dataset was found for dust, sand or floor sweepings.

**E-waste, batteries, CFL / tube lights**
- **ETID (E-Tadweer)** v1: 6,269 images, 7 classes (Battery, Cable, Keyboard, Laptop, Mobile Phone, Mouse, PCB), CC BY 4.0 — [Mendeley bndsgcspbx](https://data.mendeley.com/datasets/bndsgcspbx/1). **ETID-v2**: 14,055 images, 23 classes, plain background, CC BY 4.0 — [AgaMiko review](https://github.com/AgaMiko/waste-datasets-review/blob/main/README.md)
- **RecyBat24** (Li-ion batteries in e-waste): Zenodo image dataset under CC BY 4.0. A related record of the same name is CC BY-NC-ND 4.0. Check which record you download. — [Zenodo 15232653](https://zenodo.org/records/15232653); [Zenodo 15490523](https://zenodo.org/records/15490523)
- **Annotated datasets for WEEE identification and battery detection/classification** (paper) — [ResearchGate](https://www.researchgate.net/publication/406209594_Annotated_datasets_for_waste_electrical_and_electronic_equipment_identification_and_battery_detection_and_classification); licence not retrieved
- Roboflow e-waste sets with "Compact-Fluorescent-Lamps", "Straight-Tube-Fluorescent-Lamp" and "Battery" classes under CC BY 4.0 — [Roboflow e-waste-dataset](https://universe.roboflow.com/electronic-waste-detection/e-waste-dataset-r0ojc) (via search snippet)
- **Custom Bangladeshi E-Waste Image Dataset** (Mendeley); licence not retrieved — [Mendeley 77383kmdnw](https://data.mendeley.com/datasets/77383kmdnw/1)
- Kaggle 12-class "battery" class (945 images, scraped) — see Q1

### Inferences
- **Coverage matrix (best commercial-clean option, if any):**
  - Food waste → RealWaste Food Organics (CC BY), Roboflow food-wastage (CC BY, provenance to check)
  - Horticulture → RealWaste Vegetation (CC BY)
  - Other wet waste → none specific. Use food and vegetation as proxies.
  - Inerts/RDF/mixed → CODD (C&D), RealWaste Misc Trash, pLitterStreet/PlastOPol (mixed litter)
  - Floor sweepings → **none**
  - COVID waste → MaskNet (licence TBD), Roboflow biomedical sets (CC BY / CC0, provenance to check)
  - Sanitary (pads, diapers) → Roboflow Waste Segregation (diaper, napkin; CC BY). Otherwise **effectively none**.
  - Paint drums, pesticide/chemical cans → **none found**. WaRP has "canisters" and "detergents" on a conveyor, with an unclear licence.
  - Expired medicines → BanglaWaste-23 blister packs (NC), TrashBox medicines (UNCLEAR), Roboflow pharmaceutical (CC0 claimed)
  - Mercury thermometers → **none**
  - Sharps → syringes only: BanglaWaste-23 (NC), Roboflow biomedical (CC BY), Zhou et al. (licence unknown). No needle-only data.
  - Batteries / CFL → ETID (CC BY), RecyBat24 (CC BY record), Roboflow e-waste lamp sets
- Hazardous and special-care categories are rare and safety-relevant. A small, site-collected, in-house set (photographed by Adani staff, so the rights are owned) is likely unavoidable.

### Gaps
- No public dataset was found for paint drums, pesticide containers, mercury thermometers, floor sweepings, or needles as a separate class. A narrower search on Roboflow (e.g. "paint can", "aerosol", "thermometer") might find small sets; this was not done in this session.
- The licences of MaskNet, Medical-Waste-4.0 (exact), the Kitchen Food Waste dataset, FLIC, the Bangladesh food-waste set and the Nepal HCW dataset were not verified.

---

## Q3. Indian / South-Asian waste datasets and their licences

### Takeaway
A few Indian and South-Asian sets match the phone-at-site domain. DWSD (Kolkata/West Bengal, 784 phone images, 14 classes, masks) is on Mendeley with the article under CC BY; the dataset licence was not seen. The other options are the Indian Waste Image Dataset (IEEE DataPort, Eluru, AP, 234 images), QR4Change (Pune garbage dumps), spotgarbage GINI (CC0, web), BDWaste (Dhaka), BWISD (Bangladesh instance segmentation), BanglaWaste-23 (NC), and DataCluster Labs (paid). None covers hazardous or special-care categories. Licences mostly need checking on the Mendeley pages.

### Cited Findings
- **DWSD (Dense Waste Segmentation Dataset)**: 784 images (640 train / 144 test), 2,350 instances, 14 classes (plastic container, plastic bottle, thermocol, metal bottle, plastic cardboard, glass, thermocol plate, plastic, paper, plastic cup, paper cup, aluminium foil, cloth, nylon). LabelMe masks. Shot with a phone camera (16MP Sony IMX519 / 64MP Samsung GW1) in streets, parks, lawns and garbage sites at Jadavpur University, Garia (Kolkata) and Berhampore (WB). The article is "open access ... under the CC BY license", but the dataset's own licence is not stated in the article. Mendeley DOI 10.17632/gr99ny6b8p.1. — [PMC11848783](https://pmc.ncbi.nlm.nih.gov/articles/PMC11848783/)
- **Indian Waste Image Dataset for Multi-Class Object Detection and Instance Segmentation**: 234 real-world MSW photos from Eluru, Andhra Pradesh, doi 10.21227/v8dt-pf75; licence not retrieved (IEEE DataPort; access may require a subscription) — [IEEE DataPort](https://ieee-dataport.org/documents/indian-waste-image-dataset-multi-class-object-detection-and-instance-segmentation)
- **QR4Change Urban Civic Issues**: 712 garbage-dump images plus 1,259 non-garbage images from Pune (alongside potholes); licence not retrieved — [Mendeley zndzygc3p3/2](https://data.mendeley.com/datasets/zndzygc3p3/2)
- **West Bengal street-garbage dataset** (Faster-RCNN Inception-V2 paper), captured with a vehicle-mounted system; availability unclear — [ResearchGate](https://www.researchgate.net/publication/358314168_Garbage_Detection_and_Classification_using_Faster-RCNN_with_Inception-V2)
- **spotgarbage GINI**: ~2,400 web images, 3 classes, CC0 (Kaggle mirror) — [AgaMiko review](https://github.com/AgaMiko/waste-datasets-review/blob/main/README.md)
- **DataCluster Labs Domestic Trash**: 9,000+ "original" images, Indian vendor, commercial licence on request — [Kaggle](https://www.kaggle.com/datasets/dataclusterlabs/domestic-trash-garbage-dataset)
- **BDWaste (Bangladesh)**: digestible and indigestible (organic/inorganic) waste, 10 types each, from roads, local areas and dump sites around Dhaka. 2,497 raw images per the Data in Brief article (1,234 / 1,263); Mendeley lists 2,625. Includes gloves, masks and medicine packets. Licence not retrieved from Mendeley. — [Mendeley 96g5pgfnfw](https://data.mendeley.com/datasets/96g5pgfnfw); [PMC10879810](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10879810/); [DOAJ](https://doaj.org/article/8ae63907e4c04c5b99945bd2d3a93082)
- **Bangladesh Waste Instance Segmentation Dataset (BWISD)** — [Mendeley 9s7tbyg9h2](https://data.mendeley.com/datasets/9s7tbyg9h2/1); details and licence not retrieved
- **BanglaWaste-23**: CC BY-NC 4.0, phone photos, northern Bangladesh — see Q2 — [arXiv 2611.30911](https://arxiv.org/html/2611.30911)

### Inferences
- Mendeley Data datasets that accompany Data in Brief articles are commonly CC BY 4.0, but some use CC BY-NC. Each page's "Licence" field must be read before use. This is unverified here for DWSD, BDWaste, BWISD and QR4Change.
- DWSD and BDWaste are the closest domain matches for Indian ground and dump-site phone photos. They are small (under 3k images) and cover mostly dry recyclables and organics, not the 14 missing categories.

### Gaps
- I found no dataset from IITs or Swachh Bharat (government) initiatives with downloadable images. None surfaced in searches.
- No Bengaluru, Mumbai or Delhi street-waste dataset was found.

---

## Q4. Roboflow Universe: typical licences and caveats

### Takeaway
Most Roboflow Universe waste datasets show CC BY 4.0 (some show Public Domain or MIT). The uploader sets the licence, though, and Roboflow does not verify image provenance. Many sets are scraped web images or re-uploads of Kaggle sets, so the CC BY label may not convey real rights.

### Cited Findings
- On Universe, datasets are created by users, and "they set the license for the dataset". Roboflow's own service restrictions apply only to the platform/infrastructure, and the dataset's licence governs commercial use. Internal business use counts as commercial use. — [Roboflow forum: Usability of dataset for Commercial use](https://discuss.roboflow.com/t/usability-of-dataset-for-commercial-use/2847)
- A forum user notes that projects are user-created and "there is no guarantee for the data". This is user opinion, not policy. — [Roboflow forum](https://discuss.roboflow.com/t/usability-of-dataset-for-commercial-use/2847)
- Examples of waste sets with their stated licences: Waste Segregation (~5.6k images, diaper and napkin classes, CC BY 4.0); medical waste 1 (269 images, CC BY 4.0); Pharmaceutical & Biomedical Waste (Public Domain); Food Waste & Leftover Detection (113 images, CC BY 4.0); E-waste sets with CFL and tube-lamp classes (CC BY 4.0) — see the Q2 sources
- The image counts and licences for some Roboflow sets came from search snippets or secondary GitHub READMEs, so they should be confirmed on the live page. Licences can change between versions. — [BiomedicalwasteAI GitHub](https://github.com/Karthikeyantv7/BiomedicalwasteAI)

### Inferences
- Treat Roboflow CC BY 4.0 as "attribution required, provenance unverified". Inspect the images (Google-image style versus original phone photos, watermarks) and the fork history before commercial use. Prefer sets whose authors state they took the photos themselves.

### Gaps
- No official Roboflow statement on scraped content or indemnity was found.

---

## Q5. Practical caveats: label noise, scraped images, domain gap, images per class

### Takeaway
The main risks are scraped web images with unclear rights (TrashBox, Waste Pictures, Kaggle 12-class, many Roboflow sets), studio, conveyor or unused-item domains (TrashNet, Drinking Waste, Medical-Waste-4.0, ZeroWaste) that differ from phone photos of piles at Indian sites, and noisy or conflicting labels and counts. I found no authoritative source for a "minimum images per class". The figures below are engineering inferences.

### Cited Findings
- 12-class Kaggle: clothes and shoes are mostly normal (non-waste) clothing images, because "it was more difficult to get images of clothes or shoes from the garbage". A ResNet50 model card reports that the model struggled on shoes and clothes. — [Kaggle mostafaabla](https://www.kaggle.com/datasets/mostafaabla/garbage-classification) (via search snippet); [HF model card](https://huggingface.co/kendrickfff/my_resnet50_garbage_classification)
- A community "labels corrections" fork exists for the 12-class set, which implies label errors in the original — [Kaggle ENHANCED](https://www.kaggle.com/datasets/huberthamelin/garbage-classification-labels-corrections/data)
- In TACO, "most of the original classes ... have very few annotations" (long tail) — [TACO GitHub](https://github.com/pedropro/TACO)
- BanglaWaste-23 shows that classifiers should be evaluated on object-disjoint splits, because the same physical object photographed many times inflates accuracy (172 objects → 4,160 images) — [arXiv 2611.30911](https://arxiv.org/html/2611.30911)
- Medical-Waste-4.0 contains new, unused medical items, a domain gap to discarded waste — [arXiv 2611.30911](https://arxiv.org/html/2611.30911)
- Count and class inconsistencies within published datasets: DWSD reports 784 images as both original and augmented, and the TACO class count is given as 24 and as 28 — [PMC11848783](https://pmc.ncbi.nlm.nih.gov/articles/PMC11848783/). BDWaste lists 2,497, 2,625 and 2,624 images in different places — [DOAJ](https://doaj.org/article/8ae63907e4c04c5b99945bd2d3a93082)
- GlobalWasteData: "commercial use remains subject to the licensing terms of the original data sources" even when the datasets are merged — [arXiv 2602.07463](https://arxiv.org/html/2602.07463)

### Inferences
- **Images per class (engineering heuristic, not sourced):** a linear probe on strong frozen features (e.g. CLIP/DINOv2-class backbones) often works acceptably with ~50–200 images per class. Full or partial fine-tuning of a detector typically needs ~300–1,000+ instances per class. Hold out a site-specific test set of at least ~50 images per class, drawn from separate Adani sites or dates (object- and site-disjoint).
- Use public data mainly for pre-training or augmentation. Collect an Adani-owned set of phone photos at Indian sites for the rare hazardous and special-care classes, and use it for the final fine-tune and evaluation.
- For commercial deployment, a defensible public-data mix is: RealWaste + TACO + CODD + ETID + PlastOPol/pLitterStreet + TrashNet/Garbage V2/Drinking Waste, plus vetted Roboflow sets (CC BY / CC0 with original photos). Keep NC sets (ZeroWaste, BanglaWaste-23, BePLi v2) for internal benchmarking only, and only if the legal team agrees that internal R&D use is permissible. The Roboflow forum view is that internal business use counts as commercial.

### Gaps
- No peer-reviewed source on the minimum number of images per class for waste fine-tuning was retrieved.
- No quantitative study of domain shift from conveyor or studio waste data to Indian street or bin phone photos was found.
