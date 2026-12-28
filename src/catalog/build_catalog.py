import json, csv, re

HOUSE = {
    "id": "fitussi",
    "name": "Fitussi Camera Services",
    "website": "https://fitussi.co.il/",
    "scraped_at": "2026-11-01",
}

# (category_id, category_name, [(sub_id, sub_name, [items])])
# Items: plain string, or (display_name, site_name) where the site spelling differs.
CATALOG = [
    ("camera", "מצלמות", [
        ("cinema", "Cinema Camera", [
            "ARRI ALEXA 35", "ARRI ALEXA MINI LF", "ARRI ALEXA MINI",
            "Sony VENICE 6K", "Sony Rialto Camera Extension System for Sony VENICE",
            "SONY PXW-FX9", "SONY PXW FX6", "SONY FX3", "DJI Ronin 4D",
            'ARRI AMIRA',
            ('ARRI ALEXA Classic', 'ARRI ALEXA'),
            'BLACKMAGIC URSA MINI PRO 4.6K',
            'RED KOMODO 6K',
            'Canon EOS C500 Mark II',
            'BLACKMAGIC POCKET CINEMA CAMERA 6K',
        ]),
        ("hd_eng", "HD/ENG", [
            "SONY PXW-X70", "PANASONIC TM900",
            "GoPro HERO10 Black", "GoPro Hero black 7", "GoPro Hero black 5",
            'SONY PXW-X160',
            'SONY PXW-X400',
        ]),
    ]),
    ("lenses", "עדשות", [
        ("pl", "PL Mount", [
            "Leitz Summilux C Set", "ARRI SIGNATURE PRIME SET", "COOKE S4i PRIME LENSES",
            "ULTRA PRIME SET", "ZEISS High Speed MKIII + S.S TLS", "Atlas Orion ANAMORPHIC 7 lens set",
            "Sigma FF High-Speed Prime T1.5 SET", "NiSi ATHENA PRIME T2.4/1.9 FF 8 Lens Set PL",
            "ZEISS STANDARD SPEED SET", "ZEISS Super16 ArriFlex Set T1.3", "Cooke S4 14mm T2",
            "Angenieux 22-60 mm Full-Frame PL", "Angenieux 45-135 mm Full-Frame PL",
            "ARRI ALURA ZOOM 15.5-45/T2.8", "ARRI ALURA ZOOM 30-80/T2.8", "ARRI ALURA 45-250MM T2.6",
            "Angenieux 15-40mm Super35 PL", "Angenieux 30-90mm Super35", "FUJINON ZK19-90MM T2.9 CABRIO",
            "Laowa Ranger FF 3 Lens Kit 16-30mm/28-75mm/75-180mm/T2.9",
            "Canon 10.6-180mm T2.7 Super 16 Zoom PL Mount", "P+S TECHNIK SKATER Scope",
            "DZOFilm 18-28mm T8 FF Probe Zoom Macro Lens | 0° Direct View PL",
            "LAOWA 24mm T14-40 FF 2x PeriProbe PL", "LAOWA Pro2be 24mm T8 Probe Direct View PL",
            "Laowa 12mm T2.9 Zero-D Cine PL Mount", "TOKINA CINEMA AT-X 100MM T2.9 MACRO LENS",
            "ZEISS STANDARD SPEED 100MM T2.1", "ZEISS STANDARD SPEED 135MM T2.1",
            "ZEISS STANDARD SPEED 180MM T3", "TOKINA CINEMA 11-20MM T/2.9",
            'TOKINA VISTA PRIME T1.5 SET',
            'OPTAR 14MM T1.4',
            'INNOVISION PROBE I',
            'LAOWA 24MM F/14 MACRO PROBE',
            'ZEISS 70-200MM CZ.2 T/2.9',
            'ZEISS MILVUS 21,35,50,85 MM EF Set',
            'ZEISS HIGH SPEED MARK III SET',
        ]),
        ("e_ef", "E/EF Mount", [
            "Cooke SP3 FF 6 Lens Set",
            "Sony FE 14mm f/1.8 GM", "Sony FE 20mm f/1.8 G", "Sony FE 24mm f/1.4 GM",
            "Sony FE 35mm f/1.4 GM", "Sony 50mm F/1.2 GM", "Sony FE 85mm f/1.4 GM",
            "Sony FE 90mm f/2.8 Macro G", "SONY FE 16-35MM F/2.8", "Sony FE 24-70mm f/2.8 GM",
            "SONY E 70-200MM F/2.8 GM OSS", "Sony FE 24-105mm f/4 G OSS Lens",
            "CANON ZOOM 24-70MM II F/2.8L", "CANON ZOOM 16-35MM F/2.8L", "CANON ZOOM LENS EF24-105MM F/4L",
            'CARL ZEISS SLR PRIME LENSES SET',
            'SAMYANG EF PRIME SET',
            'ZEISS MILVUS 50MM F/2M MACRO',
            'Zeiss 100mm F/2 Makro Planar ZF.2',
            'FUJINON MK18-55MM T2.9 E-MOUNT',
            'FUJINON MK50-135MM T2.9 E-MOUNT',
            'SONY FE PZ 28-135MM F/4 G OSS',
            'CANON ZOOM 17-55MM F/2.8',
            'TOKINA AF 11-16MM F/2.8',
            'SONY E PZ 18-105MM F/4 G OSS LENS',
        ]),
        ("b4", "2/3 Mount", [
            "FUJINON XA16X8AXB8", "CANON J11EX4.5B4", "FUJINON A10X4.8BERM-28",
            "FUJINON A17X7.8BERM-M28C", "FUJINON A18X7.6BERM", "FUJINON A22X7.8BERM-G28",
        ]),
        ("adapters", "מתאמי עדשות", [
            "METABONES PL TO SONY E MOUNT", "Canon EF Lens to Sony NEX Speed Booster ULTRA",
            "Canon EF Lens to Sony NEX Smart Adapter",
            "Canon EF Lens to Micro Four Thirds T Speed Booster ULTRA 0.71x",
        ]),
    ]),
    ("camera_accessories", "אביזרים למצלמה", [
        ("tripods", "חצובות וראשים", [
            "Ronford Atlas 50", "RONFORD BAKER FLUID-7", "CARTONI MASTER MK2", "CARTONI MASTER 25",
            "CARTONI C 20 DUTCH HEAD", "SACHTLER 20P", "SACHTLER 18P", "SACHTLER 15", "SACHTLER 8",
            "SACHTLER ACE",
        ]),
        ("monitors", "מוניטורים", [
            "SmallHD 703 UltraBright Directors Kit + Bolt 750",
            "SmallHD 702 Directors Kit + Bolt 750",
            "SmallHD Cine 13 UHD 4K High-Bright", "SmallHD CINE 5", "SmallHD 703 UltraBright Directors Kit",
            "SmallHD 703 UltraBright", "SmallHD 702 Touch", 'SmallHD 7" Cine', "Blackmagic video assist 7",
            'Sony 18.4" Full HD Monitor', 'SONY LMD-A240 24"', 'SONY LMD-A170 17"',
            'Atomos Sumo 19" HDR/High Brightness', "ATOMOS SHOGUN Flame 7", "ATOMOS SHOGUN 7 HDR Pro",
            'PANASONIC BT-LH1710 17"', 'PANASONIC HDBT-LH910G 9"',
            'HOLLYLAND Cosmo M7 7" monitor with built-in receiver', "PIX 240i",
            'PORTKEYS BM7 7" Super Bright', 'PORTKEYS BM5 5.2"', 'BON 5.5" 3G-SDI FULL HD',
            "ASTRO WM-3014", "Wooden Camera Director's Monitor Cage",
            'SmallHD 17',
        ]),
        ("mattebox_filters", "מט בוקס ופילטרים", [
            "ARRI MATTE BOX MB-18", "ARRI LIGHTWEIGHT MATTE BOX LMB 4X5", "ARRI Lightweight Matte Boxes LMB-25",
            "Chewa Clip-On 6.6x6.6 Matte Box", "SmallRig Lightweight Carbon Fiber Matte Box",
            "CHROSZIEL SWING AWAY MATTEBOX", "CHROSZIEL CLIP ON MATTEBOX", "CHROSZIEL MATTEBOX 4X5.6",
            "CHROSZIEL MATTEBOX 4X4", "TILTA mirage VND kit",
            'Clear 4X5.65" Filter', 'NDF 4X5.65" Filter', 'NDF IR 4X5.65" Filter',
            'NDG H.Edge 4X5.65" Filter', 'NDG S.Edge 4X5.65" Filter', 'Pola 4X5.65" Filter',
            'Rota Pola 4X5.65"', 'Soft FX 4X5.65" Filter', 'Black Pro Mist 4X5.65" Filter',
            'White Pro Mist 4X5.65" Filter', "Circular Pola 138mm Filter",
            "Proxar 138mm (Close-up) Filters Set", "Schneider 138mm Diopter SPLIT Gen2 Set",
        ]),
        ("follow_focus", "פולו פוקוס ובקרת עדשות", [
            "ARRI WCU-4", "ARRI Hi-5 Hand Unit", "ARRI SXU-1 Single Axis Unit",
            "ARRI OPERATOR CONTROL UNIT OCU-1", "ARRI CFORCE", "ARRI CFORCE mini", "ARRI CFORCE MINI RF",
            "ARRI cmotion steady zoom (Black Edition)", "cmotion pan-bar zoom", "ARRI FF-4",
            "CHROSZIEL DOUBLE SIDE FOLLOW FOCUS", "CHROSZIEL ONE SIDE FOLLOW FOCUS",
            "DJI Focus Pro", "RT Motion LENS CONTROL SYSTEM", "NUCLEUS-M", "Nucleus-Nano",
            "NUCLEUS-M MICROFORCE ZOOM CONTROL",
        ]),
        ("wireless_video", "וידאו אלחוטי", [
            "TERADEK Bolt 4K LT 750", "TERADEK Serv Pro",
            "HOLLYLAND COSMO 400 Wireless Transmission System", "HOLLYLAND COSMO 600 WIRELESS",
            "HOLLYLAND COSMO 1000 Wireless Video Set", "HOLLYLAND COSMO 1500 Wireless Video Set",
        ]),
        ("video_distribution", "ממירים, מפצלים וכבלי וידאו", [
            "DECIMATOR MD-QUAD", "HS-2200 6 INPUT HD BROADCAST QUALITY MOBILE", "SPLIT SDI SIGNAL",
            "SPLIT SIGNAL HD/SDI", "BNC DRUM 50M", "HD/SDI DRUM CABLE", "MULTI CAM BNC DRUM",
        ]),
        ("rigs_stabilizers", "מכתופים ומייצבים", [
            "ARRI Vertical Adapter Set For Alexa Mini LF / Mini", "Tilta Lightweight Shoulder Rig",
            "RED ROCK FIELD CINEMA STANDARD DSLR RIG V2", "ARRI S-4", "Cinesaddle",
            "Easyrig Vario 5 with STABIL", "Easyrig 3 SERENE", "EASY RIG 2.5", "EASYRIG MINIMAX",
            "EASYRIG MINI", "READY RIG", "MANTIS-I, HAND HELD KIT",
            "DJI RONIN 2", "DJI RS 3 Pro", "DJI RS 2 Combo", "DJI RONIN-S",
            "STEADICAM FLYER", "STEADICAM ABC",
        ]),
        ("media_other", "מדיה ואחר", [
            "Codex compact drive 960GB", "ProGrade 160GB CFexpress Type A", "CFast Card", "XQD Card",
            "SXS CARD", "P2 EXPRESS CARD 512G,256G", "SD Memory Card", "v90 SD Memory Card",
            "Samsung 1TB T5 SSD", "Butt-Dolly",
            ("HOLLYLAND Solidcom 8-User Wireless Intercom System", "מערכת אינטרקום 8 משתמשים עם מרכזיה אלחוטית HOLLYLAND Solidcom"),
        ]),
    ]),
    ("sound", "סאונד", [
        ("recorders_mixers", "מקליטים ומיקסרים", [
            "SOUND DEVICES 633", "SOUND DEVICES 664", "SOUND DEVICES 788T",
            "442 SOUND DEVICES MIXER", "552 SOUND DEVICES MIXER", "BEHRINGER XENYX 2442FX",
            ("SOUNDCRAFT EFX12", "SUNDCRAFT EFX12"),
        ]),
        ("wireless_audio", "אלחוטי", [
            "LECTROSONICS 195", "LECTROSONICS 210", "LECTROSONICS 211 DIGITAL",
            "LECTROSONICS 411 DIGITAL", "LECTROSONICS SMQV",
            "SENNHEISER G2 WIRELESS", "SENNHEISER G3 WIRELESS", "SENNHEISER EZT SYSTEM",
            "SENNHEISER IFB 300 G2/G3", "SENNHEISER SKP 100", "SENNHEISER SKP 2000",
            "SONY WRR-855A", "PROTECH WT 480 SYSTEM",
        ]),
        ("mics_boom", "מיקרופונים ובום", [
            "SENNHEISER MKH 416", "SENNHEISER MKH 60", "SENNHEISER MKH-66", "SENNHEISER E835",
            "SENNHEISER MZH TABLE SYSTEM", "SANKEN COS-11S", "SONY ECM-77B", "RODE NT4", "VIDEOMIC RODE",
            "PZM AUDIO-TECHNICA",
            ("SHURE BETA-58A", "SUHRE BETA-58A"), ("SHURE SM-57", "SUHRE SM-57"),
            ("SHURE SM-58", "SUHRE SM-58"), ("SHURE SM-7", "SUHRE SM-7"),
            "K-TEK BOOM 5.80M", "K-TEK BOOM 6M", "K-TEK BOOM 7M",
        ]),
        ("audio_accessories", "אביזרי סאונד", [
            "TENTACLE SYNC TIMECODE GENERATOR", "DCODE TS-3", "SOUND DEVICES MM-1", "SOUND DEVICES MP-1",
            "SOUND DEVICES HX-3", "AKG MPA III L", "SENNHEISER MZFS 80", "SENNHEISER MZH 3042",
            "12 WAY XLR MULTICORE/STAGEBOX", "FOSTEX SPA11", "SAMSON AURO D412", "SOUNDKING FP215A-1",
            "POWER TEC SPK-200 INTERCOM SYSTEM + BELT PACKS", "SOUND BLANKET",
        ]),
    ]),
    ("logistics", "לוגיסטיקה", [
        ("generators", "גנרטורים", ["6.5KW HONDA GENERATOR", "3KW HONDA GENERATOR"]),
        ("camp", "מחנה", [
            "כסא במאי", "כיסא הפקה", "שולחן הפקה מתקפל", "גזיבו", "שמשיה", "רשת צל", "פרגוד", "מחצלת",
            "מאוורר תעשייתי", "תנור", "מיחם", "תרמוקן", "צידנית", "מגש כוסות", "מגהץ", "קרש גיהוץ",
            "מראת איפור", "מראת הלבשה", "סטנד הלבשה", "מתקן שטיפת ידיים", "מתקן לניגוב ידיים",
            "ערכת עזרה ראשונה", "פח אשפה", "מטאטא כביש", "פנס מחנה", "גרילנדה", "מגפון", "קונוס",
            "מעבר כבל כביש",
        ]),
    ]),
]



import json as _json, os as _os
_SKU_FILE = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "utopia_skus.json")
SKUS = _json.load(open(_SKU_FILE)) if _os.path.exists(_SKU_FILE) else {}
_LINK_FILE = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "item_links.json")
LINKS = _json.load(open(_LINK_FILE, encoding="utf-8")) if _os.path.exists(_LINK_FILE) else {}
_STOPS_FILE = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "set_stops.json")
SET_STOPS = _json.load(open(_STOPS_FILE, encoding="utf-8")) if _os.path.exists(_STOPS_FILE) else {}  # lens sets: stop of each lens
# a house name with the wrong stop (Data Research 25.12, ACC Boss ruling): the maker's stop, by id; the name and id stay as the house writes them
# Sources (maker pages):
#   Ultra Prime: https://www.arri.com/en/cine-lenses/arri-zeiss-fujinon-lenses/legacy/ultra-prime-lenses/arri-ultra-prime-lenses-technical-data ("Ultra Prime 16 mm T1.9" ...)
#   Viltrox Epic: https://viltrox.com/products/epic-1-33x-pl-set ("65 T2.8 ... 135 T2.4")
#   Optimo 56-152 A2S: https://www.angenieux.com/lenses/legacy-series/optimo-anamorphic-56-152-a2s-compact-lens-zoom/ ("Aperture f/3.6 – T4")
#   Sigma 135 Art: http://web.archive.org/web/20240115001947/https://www.sigmaphoto.com/135mm-f1-8-dg-hsm-a (Sigma made no EF 135 f/1.4; Utopia's page is the f/1.8)
#   AG's Sigma set, 135 T2 (set_stops.json): https://www.sigma-global.com/en/cine-lenses/ff-high-speed-prime/135_2/
# a shown name corrected by id, the id unchanged (Ofir 28.12 via ACC Boss: the Ultra Primes read T1.9); the house's own name stays as site_name, so search still finds it.
# Lists that hold the old name are renamed on load: CAT_RENAME in src/app/js/02-storage-sync.js
NAME_FIX = {f"different:zeiss-ultra-prime-{f}mm-t1-7": f"Zeiss Ultra Prime {f}mm T1.9" for f in (16, 24, 32, 50, 65, 85)}
# from the rental house's own item page (its description), by id (ACC Boss 28.12: the house's page counts as a source)
PAGE_MOUNT = {  # the page names the mount, the name doesn't
    **{f"different:canon-fd-{k}": ["EF"] for k in ("100mm-1-2-simmod", "135mm-1-2-5-s-c-simmod", "17mm-1-2-8-s-s-c-simmod", "24mm-1-2-8-s-s-c-simmod",
                                                   "35mm-1-2-s-s-c-simmod", "50mm-1-1-2-simmod", "85mm-1-1-8-s-s-c")},   # "rehoused by Simmod with cine gear and EF mount"
    "different:ironglass-cinemod-soviet-lens-set-of-6": ["PL"], "different:ironglass-cinemod-soviet-lens-set-of-7": ["PL"],   # "PL housing", each lens "PL lens"
}
PAGE_STOP = {  # the page (or the name, written in a way the parser misses) gives the stop
    **{f"different:laowa-24mm-probe-lens-{m}-mount": "f/14" for m in ("e", "ef", "pl")},   # "Laowa 24mm f/14 probe lens"
    "different:carl-zeiss-jena-80mm-f-1-8-ef-mount": "f/1.8",   # the name: "80mm F.1.8"
    "different:carl-zeiss-makro-planar-4-120mm": "f/4",          # the name: "4/120mm"
    "different:arriflex-carl-zeiss-sonnar-2-8-180mm": "f/2.8",   # the name: "2.8/ 180mm"
    "different:fujinon-xf-18-120mmf4-lm-pz-wr": "f/4",           # the name: "18-120mmF4"
    "utopia:laowa-24mm-periprobe-2x-full-frame-lens-pl-mount": "T14",   # "T/14-40"
    "utopia:canon-hj11x4-7b-hd-wide-cine-zoom-lens": "T2.1", "utopia:canon-hj21x7-5b-hd-cine-zoom-lens": "T2.1",   # "Cine Zoom Lens T2.1"
    "utopia:canon-j17x7-7b4-standard-zoom-lens": "f/1.8",   # "F-Stop 1.8"
    **{f"utopia:fujinon-{k}": "f/1.8" for k in ("ha18x7-6-berm-hd-tele-lens", "ha19x7-4berd-s6-tele-lens", "za22x7-6-berm-hd-tele-lens")},   # "Fast f/1.8 Max Aperture"
    "fitussi:angenieux-15-40mm-super35-pl": "T2", "fitussi:angenieux-30-90mm-super35": "T2",   # "f/1.9, T2.0"
    "fitussi:angenieux-22-60-mm-full-frame-pl": "T3", "fitussi:angenieux-45-135-mm-full-frame-pl": "T3",   # "f/2.8 – T3.0"
    "glikson:peleng-8mm-fisheye-super-35-pl-mount": "f/3.5",   # "3.5 F stop"
}
PAGE_LENS = {  # other lens fields the page gives, filled only where empty
    "utopia:zeiss-master-macro-100-pl-mount": {"focals": "100mm", "stop": "T2", "coverage": "S35"},   # "100 mm macro", "T2.0 (infinity)", "Designed for the ANSI Super 35 image format"
    "utopia:schneider-isco4all-lens-set-43-58-85mm-54mm-cu-1-x1-5-t-2-4-ef-mount": {"coverage": "FF"},   # "the world's first full frame lens set"
}
STOP_FIX = {
    **{f"different:zeiss-ultra-prime-{f}mm-t1-7": "T1.9" for f in (16, 24, 32, 50, 65, 85)},   # ZEISS Ultra Prime: T1.9
    "utopia:viltrox-epic-65mm-t2-macro-1-33x-full-frame-anamorphic-lens-pl-mount": "T2.8",      # Viltrox Epic 65mm T2.8 Macro
    "utopia:viltrox-epic-135mm-t2-macro-1-33x-full-frame-anamorphic-lens-pl-mount": "T2.4",     # Viltrox Epic 135mm T2.4 Macro
    "utopia:angenieux-optimo-anamorphic-zoom-56-152mm-t2-8": "T4",                              # Angenieux Optimo 56-152 A2S: T4
    "utopia:sigma-ef-135mm-f-1-4-dg-hsm-art": "f/1.8",                                          # the page is Sigma's 135mm f/1.8 DG HSM Art
}

def slug(s):
    s = s.lower()
    s = re.sub(r"[^\w֐-׿]+", "-", s)
    return s.strip("-")


import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from brands import brand_of
from meta import (title_case, filter_sub, filter_group, filter_sort_key, DENSITY_HOUSES, DENSITY_ORDER, density_sort_key, FILTER_SUBS, FILTER_GROUP_BY, SIZE_ORDER, FILTER_WORDS,
                  is_txrx, wl_kit, camera_meta, lens_meta, MEDIA_SUBS, MEDIA_ORDER, media_kind, media_group, FF_ORDER, ff_group, POWER_ORDER, power_group,
                  FUNC_GROUPS, func_group, ND_SET_DENSITIES, ITEM_KIND)

EXCLUDE = {"logistics"}  # camera dept only, plus the grip and sound items the user picked (picks_data.py, different_data.py)

# App UI is English: category and subcategory display names
EN = {
    "מצלמות": "Cameras", "עדשות": "Lenses", "אביזרים למצלמה": "Camera Accessories",
    # Fitussi
    "מתאמי עדשות": "Lens Adapters", "חצובות וראשים": "Tripods & Heads", "מוניטורים": "Monitors",
    "מט בוקס ופילטרים": "Matte Boxes", "פולו פוקוס ובקרת עדשות": "Follow Focus & Lens Control",
    "וידאו אלחוטי": "Wireless Video", "אינטרקום": "Intercoms", "ממירים, מפצלים וכבלי וידאו": "Converters, Splitters & Video Cables",
    "מכתופים ומייצבים": "Rigs & Stabilizers", "מדיה ואחר": "Media & Other",
    # Utopia cameras
    "פילם": "Film", "קומפקטיות": "Compact Camcorders", "PTZ / רובוטיות": "PTZ / Robotic",
    "אקשן / 360 / תלת־ממד": "Action / 360 / 3D", "מיני ומוסתרות": "Mini & Hidden",
    # Utopia lenses
    "סטים - פריים קולנוע": "Cine Prime Sets", "פריים קולנוע בודדות": "Cine Primes", "זום קולנוע": "Cine Zooms",
    "אנמורפיות": "Anamorphic", "פרוב, מאקרו ומיוחדות": "Probe, Macro & Specialty",
    "E Mount (סטילס)": "E Mount (Stills)", "EF Mount (סטילס)": "EF Mount (Stills)", "MFT (סטילס)": "MFT (Stills)",
    "L / G / DL Mount (סטילס)": "L / G / DL Mount (Stills)", "2/3 B4 (ברודקאסט)": '2/3" B4 (Broadcast)',
    "מתאמים ואקסטנדרים": "Adapters & Extenders",
    # Utopia accessories
    "חצובות, ראשים ופדסטלים": "Tripods, Heads & Pedestals", "מוניטורים ו־EVF": "Monitors & EVFs",
    "מט בוקס": "Matte Boxes", "פילטרים": "Filters", "ממירים, מתגים והפצת וידאו": "Converters, Switchers & Distribution",
    "מתקני רכב ומגנטים": "Car Mounts & Magnets", "סוללות, מטענים וחשמל": "Batteries, Chargers & Power",
    "מדיה, מקליטים וקוראי כרטיסים": "Media, Recorders & Card Readers", "תת־ימי": "Underwater",
    "אביזרים כלליים": "General Accessories",
}


# Equipment-list sections, taken from the user's own Word list layout
SECTIONS = [
    ("camera", "Camera", "L"), ("lens", "Lens", "L"), ("support", "Support", "L"),
    ("display", "Display", "L"), ("filters", "Filters", "L"),
    ("media", "Media", "R"), ("accessories", "Camera Accessories", "R"), ("power", "Power", "R"),
    ("grip", "Grip", "R"), ("aks", "AKS", "R"),
]
SUB_SECTION = {
    "camera": "camera", "lenses": "lens",
    "tripods": "support", "rigs_stabilizers": "support", "car_mounts": "support",
    "monitors": "display", "wireless_video": "display", "intercoms": "accessories", "video_distribution": "display",
    "filters": "filters", "mattebox": "accessories", "mattebox_filters": "accessories", "follow_focus": "accessories",
    "underwater": "accessories", "general": "accessories",
    "power": "power", "media_recorders": "media", "media_other": "media",
    "media": "media", "card_readers": "media", "recorders": "media", "other": "accessories",
    "stills_flash": "accessories",
    # Grip and Sound (picked from the houses' grip and sound departments, 26.11.2026)
    "camera_mounting": "grip", "camera_movement": "grip", "stands": "grip", "clamps": "grip", "boxes": "grip",
    "sound_wireless": "accessories", "sound_recorders": "accessories", "sound_speakers": "accessories",
    # AG and Glikson (19.12.2026): all of their grip, their timecode gear and XLR gun mics; Glikson's Nikon F lenses
    "fabrics_frames": "grip", "backgrounds": "grip", "hanging": "grip", "carts": "aks",
    "sound_timecode": "accessories", "sound_camera_mics": "accessories",
}


def section_of(cat_id, sub_id, name):
    if cat_id in ("camera", "lenses", "filters"):
        return {"camera": "camera", "lenses": "lens", "filters": "filters"}[cat_id]
    if re.match(r"(APPLE|DELL)\b", name):
        return "media"
    if re.search(r"Magliner|Camera Cart", name):
        return "aks"
    if name.startswith("Butt-Dolly"):
        return "support"
    if name.startswith("HOLLYLAND Solidcom"):
        return "accessories"
    return SUB_SECTION[sub_id]


def regroup_filters(catalog):
    """Pull every filter out of its original subcategory into a Filters category with the user's subcategories."""
    buckets = {k: [] for k, _ in FILTER_SUBS}
    out = []
    for cat_id, cat_name, subs in catalog:
        new_subs = []
        for sub_id, sub_name, items in subs:
            keep = []
            for it in items:
                nm = it[0] if isinstance(it, tuple) else it
                if sub_id == "filters" or (sub_id == "mattebox_filters" and FILTER_WORDS.search(nm)):
                    buckets[filter_sub(nm)].append(it)
                else:
                    keep.append(it)
            new_subs.append((sub_id, sub_name, keep))
        out.append((cat_id, cat_name, new_subs))
        if cat_id == "camera_accessories":
            out.append(("filters", "Filters", [(k, n, buckets[k]) for k, n in FILTER_SUBS]))
    return out


def regroup_media(catalog):
    """Split the media subcategories into Media / Card Readers / Recorders & Decks / Other."""
    out = []
    for cat_id, cat_name, subs in catalog:
        new_subs = []
        for sub_id, sub_name, items in subs:
            if sub_id not in ("media_recorders", "media_other"):
                new_subs.append((sub_id, sub_name, items))
                continue
            buckets = {k: [] for k, _ in MEDIA_SUBS}
            for it in items:
                nm = it[0] if isinstance(it, tuple) else it
                buckets[media_kind(nm)].append(it)
            new_subs += [(k, n, buckets[k]) for k, n in MEDIA_SUBS]
        out.append((cat_id, cat_name, new_subs))
    return out


def en(name):
    out = EN.get(name, name)
    # English names already (Filters category from meta.FILTER_SUBS)
    assert not re.search(r"[֐-׿]", out), f"untranslated: {name}"
    return out


# items the rental house rents in two versions: listed twice, one per version, so the list says which one.
# The first version keeps the item's id (lists that already have it keep it); the second gets its own.
def _ez(n, s35, s35_stop, ff, ff_stop):
    return [{"name": f"Angenieux EZ-{n} {s35} {s35_stop} Super35 PL/E/EF Mount", "lens": {"focals": s35.replace("-", "\u2013"), "stop": s35_stop, "coverage": "S35"}},
            {"id": "-ff", "name": f"Angenieux EZ-{n} {ff} {ff_stop} Full-Frame PL/E/EF Mount", "lens": {"focals": ff.replace("-", "\u2013"), "stop": ff_stop, "coverage": "FF"}}]
VARIANTS = {
    "utopia:angenieux-ez-1-30-90mm-t2-super35-45-135mm-t3-full-frame-pl-e-ef-mount": _ez(1, "30-90mm", "T2", "45-135mm", "T3"),
    "utopia:angenieux-ez-2-15-40mm-t2-super35-22-60mm-t3-full-frame-pl-e-ef-mount": _ez(2, "15-40mm", "T2", "22-60mm", "T3"),
    "utopia:angenieux-ez-3-45-165mm-t2-3-super35-68-250mm-t3-5-full-frame-pl-e-ef-mount": _ez(3, "45-165mm", "T2.3", "68-250mm", "T3.5"),
    "utopia:cartoni-focus-22-fluid-head-150-100mm": [{"name": "Cartoni Focus 22 Fluid Head 100mm"}, {"id": "-150mm", "name": "Cartoni Focus 22 Fluid Head 150mm"}],
}
# Fitussi's cards, one line per size it rents (sizes from Ofir and from the site, 26.11); the size without an "id" keeps the item's id
def _sizes(base, keep, *sizes):
    return [{**({} if s == keep else {"id": "-" + s.lower()}), "name": f"{base} {s}"} for s in sizes]
VARIANTS.update({
    "fitussi:cfast-card": _sizes("CFast Card", "256GB", "128GB", "256GB", "512GB"),
    "fitussi:xqd-card": _sizes("XQD Card", "64GB", "64GB", "120GB", "128GB"),
    "fitussi:sxs-card": _sizes("SxS Card", "128GB", "16GB", "32GB", "64GB", "128GB"),
    "fitussi:sd-memory-card": _sizes("SD Memory Card", "64GB", "32GB", "64GB", "128GB", "256GB"),
    "fitussi:v90-sd-memory-card": _sizes("V90 SD Memory Card", "64GB", "64GB", "128GB", "256GB"),
    "fitussi:p2-express-card-512g-256g": _sizes("P2 Express Card", "512GB", "256GB", "512GB"),
    "different:cfast-512": [{"name": "CFast 512GB"}],  # "512" on the site is GB (Ofir, 26.11)
})
def with_variants(item):
    vs = VARIANTS.get(item["id"])
    if not vs:
        return [item]
    out = []
    for v in vs:
        x = json.loads(json.dumps(item))
        x["id"] = item["id"] + v.get("id", "")
        x["name"] = v["name"]
        x.setdefault("site_name", item["name"])
        if "lens" in v:
            x["lens"] = {**{k: val for k, val in (x.get("lens") or {}).items() if k != "note"}, **v["lens"]}
        out.append(x)
    return out


# The standard top level of every house (Ofir 20.12, from his own Utopia layout): Cameras, Lenses, Support, Display, Camera Accessories,
# Media, Power, Filters, Grip, Sound (the picked items). Media holds Card Readers and one subcategory per card kind. No AKS: his own
# preference, Camera Accessories is enough for everyone else (Ofir)
STD_ORDER = [("camera", "Cameras"), ("lenses", "Lenses"), ("support", "Support"), ("display", "Display"), ("camera_accessories", "Camera Accessories"),
             ("media", "Media"), ("power", "Power"), ("filters", "Filters"), ("aks", "AKS"), ("grip", "Grip"), ("sound", "Sound")]
STD_MOVE = {"tripods": "support", "rigs_stabilizers": "support", "car_mounts": "support",
            "wireless_video": "display", "monitors": "display", "video_distribution": "display",
            "card_readers": "media", "power": "power"}
CARD_SUB_ORDER = ["CFast 2.0", "CFexpress Type A", "CFexpress Type B", "Codex Compact Drive", "SD", "microSD", "SSD", "AXS", "DJI PROSSD",
                  "P2 / expressP2", "RED Mini-Mag", "CF", "XQD", "SxS"]


def card_sub_id(kind):
    return "media-" + slug(kind)


AKS_SUBS = [("slates", "Slates & Clappers"), ("carts", "Carts"), ("bags", "Bags & Rain Covers")]
AKS_RX = [("slates", re.compile(r"\bclapper\b|\bslate\b", re.I)), ("carts", re.compile(r"\bcart\b|magliner", re.I)),
          ("bags", re.compile(r"rain cover|backpack|(?<!flag )(?<!sand )(?<!steady )(?<!rat )\bbag\b", re.I))]


def standard_layout(cats):
    by = {c["id"]: c for c in cats}
    new = {cid: by.get(cid) or {"id": cid, "name": name, "subcategories": []} for cid, name in STD_ORDER}
    for cid, name in STD_ORDER:
        new[cid]["name"] = name
    # AKS (Ofir 21.12): what has no other place: slates and clappers, carts, bags and rain covers (apple boxes and sandbags stay in Grip)
    aks = {k: {"id": k, "name": n, "items": []} for k, n in AKS_SUBS}
    for c in cats:
        if c["id"] in ("camera", "lenses", "filters"):
            continue
        for sub in c["subcategories"]:
            keep = []
            for it in sub["items"]:
                k = next((k for k, rx in AKS_RX if rx.search(it["name"])), None)
                if k:
                    it["section"] = "aks"
                    aks[k]["items"].append(it)
                else:
                    keep.append(it)
            sub["items"] = keep
    moved = [("aks", aks[k]) for k, _ in AKS_SUBS]
    for c in cats:
        keep = []
        for sub in c["subcategories"]:
            to = STD_MOVE.get(sub["id"])
            if sub["id"] == "media":  # the cards: one subcategory per kind
                kinds = {}
                for it in sub["items"]:
                    kinds.setdefault(it.get("group") or "Other", []).append(it)
                order = CARD_SUB_ORDER + [k for k in sub.get("groups", []) if k not in CARD_SUB_ORDER] + sorted(set(kinds) - set(CARD_SUB_ORDER) - set(sub.get("groups", [])))
                for k in order:
                    if k in kinds:
                        moved.append(("media", {"id": card_sub_id(k), "name": k, "card": k, "items": kinds[k]}))
            elif to and to != c["id"]:
                moved.append((to, sub))
            else:
                keep.append(sub)
        c["subcategories"] = keep
    for to, sub in moved:
        subs = new[to]["subcategories"]
        same = next((x for x in subs if x["id"] == sub["id"]), None)
        if same:
            same["items"] += sub["items"]
        else:
            subs.append(sub)
    order = {sid: n for n, sid in enumerate(["tripods", "rigs_stabilizers", "car_mounts", "wireless_video", "monitors", "video_distribution", "card_readers"])}
    for c in new.values():
        c["subcategories"] = [x for x in c["subcategories"] if x["items"]]
        if c["id"] in ("support", "display", "media"):
            c["subcategories"].sort(key=lambda x: order.get(x["id"], 100))
    return [new[cid] for cid, _ in STD_ORDER if new[cid]["subcategories"]] + [c for c in cats if c["id"] not in new and c["subcategories"]]


def build(houses):
    data = {"app": "AC CamList", "schema_version": 4,
            "sections": [{"id": i, "name": n, "column": c} for i, n, c in SECTIONS],
            "rental_houses": []}
    rows = []
    for house, catalog in houses:
        h = {**{k: v for k, v in house.items() if k != "manual"}, "categories": []}
        seen = set()
        for cat_id, cat_name, subs in catalog:
            if cat_id in EXCLUDE:
                continue
            cat_name = en(cat_name)
            cat = {"id": cat_id, "name": cat_name, "subcategories": []}
            for sub_id, sub_name, items in subs:
                if not items:
                    continue
                sub_name = en(sub_name)
                sub = {"id": sub_id, "name": sub_name, "items": []}
                names = []
                for it in items:
                    name, site_name = (it if isinstance(it, tuple) else (it, it))
                    iid = f"{house['id']}:{slug(name)}"
                    if iid in seen:  # site cross-lists items; keep the first placement
                        print(f"  dup skipped [{house['id']}]: {name}")
                        continue
                    seen.add(iid)
                    display = title_case(name)
                    if iid in NAME_FIX:
                        display = NAME_FIX[iid]
                    if iid in ND_SET_DENSITIES:
                        display += f" ({ND_SET_DENSITIES[iid]})"
                    if iid in ITEM_KIND:
                        display += " " + ITEM_KIND[iid]
                    item = {"id": iid, "name": display, "brand": brand_of(name), "section": section_of(cat_id, sub_id, name)}
                    if house["id"] in ("different", "ag", "glikson"):  # names that often start with a size or a type, not the maker
                        import different_data as _dd, ag_data as _ag
                        from brands import GENERIC as _G
                        item["brand"] = (_dd if house["id"] == "different" else _ag).maker(name, item["brand"], _G)
                    if site_name != display:
                        item["site_name"] = site_name
                    lm = lens_meta(house["id"], cat_id, sub_id, name)
                    if lm:
                        item["lens"] = lm
                        if lm.get("sku"):
                            item["sku"] = lm.pop("sku")
                        if SET_STOPS.get(iid):
                            lm["stops"] = SET_STOPS[iid]
                        if PAGE_STOP.get(iid) and not lm.get("stop"):
                            lm["stop"] = PAGE_STOP[iid]
                        for k, v in PAGE_LENS.get(iid, {}).items():
                            lm.setdefault(k, v)
                        if PAGE_MOUNT.get(iid):
                            lm["mounts"] = PAGE_MOUNT[iid]
                        if STOP_FIX.get(iid):
                            lm["stop"] = STOP_FIX[iid]
                    if LINKS.get(iid):  # product page on the rental house's site
                        item["url"] = LINKS[iid]
                    if SKUS.get(iid):  # SKU from the rental house's store
                        item["sku"] = SKUS[iid]
                    cm = camera_meta(cat_id, sub_id, name)
                    if cm:
                        item["camera"] = cm
                    if name in house.get("manual", []):
                        item["manual"] = True
                    if is_txrx(sub_id, name):
                        wk = wl_kit(name)
                        if wk:
                            item["wlk"] = wk   # its make-up fixed by its name: plain pieces, no TX/RX choice (Ofir 28.12)
                        else:
                            item["txrx"] = True
                    for x in with_variants(item):
                        sub["items"].append(x)
                        names.append(name)
                    rows.append([house["name"], cat_name, sub_name, item["brand"], display, dict((a, b) for a, b, _ in SECTIONS)[item["section"]], item.get("sku", ""), (item.get("lens") or {}).get("coverage", "") or (item.get("camera") or {}).get("sensor", ""), (item.get("lens") or {}).get("focals", ""), (item.get("lens") or {}).get("stop", ""), item.get("site_name", ""), item.get("url", "")])
                # third level: filters by size or type, cards and readers by card type, the rest by brand
                if cat_id == "filters":
                    dens = sub_id in ("nd", "ndg") and house["id"] in DENSITY_HOUSES
                    for item, nm in zip(sub["items"], names):
                        item["group"] = filter_group(sub_id, nm, house["id"])
                    order = {id(i): (density_sort_key(nm) if dens else filter_sort_key(sub_id, nm)) for i, nm in zip(sub["items"], names)}
                    sub["items"].sort(key=lambda i: order[id(i)])
                    sub["groupBy"] = "density" if dens else FILTER_GROUP_BY.get(sub_id, "type")
                    present = {i["group"] for i in sub["items"]}
                    sub["groups"] = ([g for g in DENSITY_ORDER if g in present] if dens else
                                     [g for g in SIZE_ORDER if g in present] if sub["groupBy"] == "size" else sorted(present))
                elif sub_id in ("media", "card_readers"):
                    for item, nm in zip(sub["items"], names):
                        item["group"] = media_group(nm)
                    sub["groupBy"] = "type"
                    present = {i["group"] for i in sub["items"]}
                    sub["groups"] = [g for g in MEDIA_ORDER if g in present] + sorted(present - set(MEDIA_ORDER))
                elif sub_id == "follow_focus":
                    for item, nm in zip(sub["items"], names):
                        item["group"] = ff_group(nm)
                    sub["groupBy"] = "type"
                    present = {i["group"] for i in sub["items"]}
                    sub["groups"] = [g for g in FF_ORDER if g in present]
                    sub["brandSplit"] = ["Wireless Follow Focus"]  # inside this group, list items under their manufacturer
                elif sub_id == "power":
                    for item, nm in zip(sub["items"], names):
                        item["group"] = power_group(nm)
                    sub["groupBy"] = "type"
                    present = {i["group"] for i in sub["items"]}
                    sub["groups"] = [g for g in POWER_ORDER if g in present]
                    sub["brandSplit"] = list(sub["groups"])  # each type is divided by manufacturer
                elif cat_id == "camera_accessories" and sub_id in FUNC_GROUPS:  # by what it's for: Laptops & Tablets, Gimbals, Fluid Heads...
                    for item, nm in zip(sub["items"], names):
                        item["group"] = func_group(sub_id, nm)
                    present = {i["group"] for i in sub["items"]}
                    if len(present) > 1:
                        sub["groupBy"] = "type"
                        sub["groups"] = [g for g in FUNC_GROUPS[sub_id][0] if g in present]
                        sub["groupDefault"] = FUNC_GROUPS[sub_id][2]  # where an item moved in from elsewhere lands
                        # a big group with several makers is divided by manufacturer inside (Fluid Heads: Cartoni, O'Connor, Sachtler...)
                        sub["brandSplit"] = [g for g in sub["groups"] if sum(1 for i in sub["items"] if i["group"] == g) >= 7 and len({i["brand"] for i in sub["items"] if i["group"] == g}) >= 3]
                    else:
                        for item in sub["items"]: item.pop("group", None)
                cat["subcategories"].append(sub)
            if cat["subcategories"]:
                h["categories"].append(cat)
        h["categories"] = standard_layout(h["categories"])
        data["rental_houses"].append(h)
    return data, rows


if __name__ == "__main__":
    import sys, os
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import utopia_data, different_data, ag_data, glikson_data
    from picks_data import add_picks
    out = sys.argv[1]
    # a house's own sound department stays out: only the sound items the user picked go in
    prep = lambda h, cat: (h, regroup_media(regroup_filters(add_picks(h["id"], [c for c in cat if c[0] != "sound"]))))
    data, rows = build([prep(HOUSE, CATALOG), prep(utopia_data.HOUSE, utopia_data.CATALOG), prep(different_data.HOUSE, different_data.CATALOG), prep(ag_data.HOUSE, ag_data.CATALOG), prep(glikson_data.HOUSE, glikson_data.CATALOG)])
    with open(f"{out}/ac_cam_list_inventory.json", "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    with open(f"{out}/ac_cam_list_inventory.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["Rental house", "Category", "Subcategory", "Brand", "Item", "List section", "SKU", "Coverage / sensor", "Focal lengths", "Stop", "Name on site (if different)", "Product page"])
        w.writerows(rows)
    for h in data["rental_houses"]:
        tot = 0
        for cat in h["categories"]:
            n = sum(len(s["items"]) for s in cat["subcategories"])
            tot += n
            print(h["id"], cat["name"], n, {s["name"]: len(s["items"]) for s in cat["subcategories"]})
        print(h["id"], "TOTAL", tot)
