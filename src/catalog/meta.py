"""Display-name casing, filter subcategories, lens/camera specs and TX/RX flags."""
import re
from brands import CANON

# ---------------------------------------------------------------- title case
ACRONYMS = set("""
PL LPL EF EF-S RF FE GM OSS ND NDF NDG IRND IR VND CPL HT UV FX VFX HD UHD SDI HDMI BNC LCD OLED EVF TX RX XQD SSD SD SDXC
USB UPS DSLR PTZ ENG CCU MFT LF FF VV S35 OIS WR AF MF DC AC II III IV MKII MKIII XD CP TLS SE LT XT TB IP DMX LDS
PXW PMW PDW DVW DSR HVR BRC NEX ILME FS AU AG AJ HC AW BT LMD PVM DMW VW VM NP BP BC LC CA DE RM RCU MCX HVS DVK RMC UMC SMC
SXU WCU OCU RIA ZMU UDM CLM LMB MB MMB CBP LS ZSD ERD HDX UMS XLR DA VS SFP VGA DVI CF UHS AXS TC CU ARRI RED DJI JVC AJA
IBE MTF SWIT BOXX BLKBRD DVTEC RBI TV QLED HDR LED RGB CTRL USB-C GPS POV PD MD HX RDA DUCC TS GR SB EX ENG APO XF ATX AT-X
DL DG CN CN-E HSM DX ZE CF B4 LT DS WRSD IASE IRSE BERM BERD ERM BEVM DIY TB3 EOS PZ ASPH GF LM RS RT FD HFR DECT HUB
GB PC TRS RFI MMX SR YC USBC
""".split())
SPECIAL = {k: v for k, v in CANON.items() if v and v.lower() == k}  # casing only, never a different label
SPECIAL.update({
    "smallhd": "SmallHD", "dzofilm": "DZOFilm", "fxlion": "FXLion", "gopro": "GoPro", "insta360": "Insta360",
    "varicam": "VariCam", "macbook": "MacBook", "ipad": "iPad", "polarpro": "PolarPro", "prograde": "ProGrade",
    "sandisk": "SanDisk", "o'connor": "O'Connor", "o'cell": "O'Cell", "smallrig": "SmallRig", "ttartisan": "TTArtisan",
    "fotodiox": "FotodioX", "kippertie": "KipperTie", "abonair": "ABonAir", "avmatrix": "AVMatrix", "ultrabright": "UltraBright",
    "hyperdeck": "HyperDeck", "ultrastudio": "UltraStudio", "easytilt": "EasyTilt", "megagrip": "MegaGrip",
    "periprobe": "PeriProbe", "pro2be": "Pro2be", "cfast": "CFast", "cfexpress": "CFexpress", "sxs": "SxS",
    "prossd": "PROSSD", "redmag": "REDMAG", "cforce": "cforce", "cmotion": "cmotion", "cinealta": "CineAlta",
    "skypanel": "SkyPanel", "videohub": "Videohub", "atem": "ATEM", "nucleus-m": "Nucleus-M", "mimic": "MIMIC",
    "movi": "MoVI", "vidiu": "Vidiu", "minimax": "Minimax", "scubacam": "SCUBACAM", "seafrogs": "SeaFrogs",
    "expressp2": "expressP2", "lumix": "Lumix", "otus": "Otus", "s4i": "S4i", "s4\\i": "S4i", "cineview": "CineView",
    "ronin-s": "Ronin-S", "ronin-m": "Ronin-M", "ronin-mx": "Ronin-MX", "pixelbrick": "PixelBrick", "zip": "Zip",
    "ezt": "EZT", "i/o": "I/O", "at-x": "AT-X", "ll": "II",
})
LOWER_KEEP = {"mm"}


def _chunk(c):
    if not c:
        return c
    low = c.lower()
    if low in SPECIAL:
        return SPECIAL[low]
    if c.upper() in ACRONYMS:
        return c.upper()
    if len(c) == 1:
        return c.upper()
    if "." in c:  # H.Edge, S.E, B.Pro
        return c if c.isupper() else c[0].upper() + c[1:]
    if c[1:] != c[1:].lower() and c[1:] != c[1:].upper():  # already mixed case: SmallHD-style
        return c[0].upper() + c[1:]
    return c[0].upper() + c[1:].lower()


def title_case(name):
    out = []
    for word in name.split(" "):
        m = re.match(r"^([\"'(\[“]*)(.*?)([\"')\],:;”″]*)$", word)
        pre, core, post = m.groups()
        if not core:
            out.append(word)
            continue
        low = core.lower()
        if low in SPECIAL:
            out.append(pre + SPECIAL[low] + post)
            continue
        if re.search(r"\d", core) or re.match(r"^f/", core, re.I):
            out.append(re.sub(r"(\d)MM\b", r"\1mm", word))  # model codes, sizes, focal lengths, stops: keep as written
            continue
        parts = re.split(r"([-/&\\+])", core)
        out.append(pre + "".join(p if p in "-/&\\+" else _chunk(p) for p in parts) + post)
    return " ".join(out)


# ---------------------------------------------------------------- filters
FILTER_SUBS = [
    ("nd", "ND"), ("ndg", "ND Grad"), ("polarizers", "Polarizers"), ("diffusers", "Diffusers"),
    ("diopters", "Diopters"), ("effects", "Effects"), ("clear", "Clear & Protectors"),
]
FILTER_GROUP_BY = {"nd": "size", "ndg": "size"}  # the rest group by filter type
SIZE_ORDER = ["4x4", "4x5.6", "6x6", "Round & Variable"]
FILTER_WORDS = re.compile(r"filter|\bnd[fg]?\b|pola|pro mist|diopter|proxar", re.I)


def _size(n):
    if re.search(r"4[\"”]?\s*[x×]\s*5\.6", n, re.I):
        return "4x5.6"
    if re.search(r"4[\"”]?\s*[x×]\s*4(?![.\d])", n, re.I):
        return "4x4"
    if re.search(r"6(\.6)?[\"”]?\s*[x×]\s*6", n, re.I):
        return "6x6"
    return "Round & Variable"


def filter_sub(n):
    if re.search(r"clear|protector|explosion", n, re.I):
        return "clear"
    if re.search(r"close-?up|diopter|proxar", n, re.I):
        return "diopters"
    if re.search(r"pola|polariz|\bcpl\b", n, re.I):
        return "polarizers"
    if re.search(r"\bndg\b|grad", n, re.I):
        return "ndg"
    if re.search(r"\bndf\b|\birnd\b|\bnd\b|\bvnd\b|variable nd|solid nd|nd\d", n, re.I):
        return "nd"
    if re.search(r"mist|glimmer|soft ?[/-]? ?fx|pearlescent|satin|diffusion|black diff\b|black magic|low contrast|allure", n, re.I):
        return "diffusers"
    return "effects"


# the densities in an ND set, shown after its name (Ofir, 30.11); the item's id stays the same
ND_SET_DENSITIES = {
    "different:4x5-65-nd-set-of-3-tiffen": "0.3, 0.6, 0.9",
    "different:4x5-65-arri-nd-set-of-3": "0.3, 0.6, 0.9",
}
# what an item is, after a name that is only a model number (ACC Boss for Learning Curve, 22.12): from the house's own page; the id stays the same
ITEM_KIND = {
    "utopia:swit-d-3004s": "4-Channel V-Mount Charger",
    "utopia:swit-sc-302s": "2-Channel V-Mount Charger",
    "utopia:swit-s-8d58": "Battery for Panasonic VW-VBG",
    "utopia:chiayo-challenger-1000": "Portable PA Speaker",
}
DENSITY_HOUSES = {"different"}  # houses whose ND filters are single filters: folders by density, not by size (Ofir, 26.11)
DENSITY_ORDER = ["ND 0.3", "ND 0.6", "ND 0.9", "ND 1.2", "ND 1.5", "ND 1.8", "ND 2.1", "Variable ND", "ND Sets",
                 "NDG 0.3", "NDG 0.6", "NDG 0.9", "NDG Sets", "Other"]


def _density_group(sub, n):
    if re.search(r"variable|vario|fader|\bvnd\b", n, re.I): return "Variable ND"
    if re.search(r"\bset\b|\bkit\b", n, re.I): return "NDG Sets" if sub == "ndg" else "ND Sets"
    m = re.search(r"(?:\bir)?ndg?\s*([0-2]\.\d)\b(?!\d)|\bgrad\s+([0-2]\.\d)\b", n, re.I)
    if not m: return "Other"
    d = m.group(1) or m.group(2)
    return ("NDG " if sub == "ndg" else "ND ") + d


def filter_group(sub, n, house=None):
    if sub in ("nd", "ndg"):
        return _density_group(sub, n) if house in DENSITY_HOUSES else _size(n)
    if sub == "diffusers":
        for pat, g in [(r"warm pro-?mist", "Warm Pro-Mist"), (r"b\.?\s?pro-?mist|black pro[- ]?mist", "Black Pro-Mist"),
                       (r"pro[- ]?mist", "Pro-Mist"), (r"glimmer", "Glimmerglass"), (r"soft ?[/-]? ?fx", "Soft FX"), (r"black magic", "Hollywood Black Magic"),
                       (r"pearlescent", "Pearlescent"), (r"satin", "Black Satin"), (r"allure mist black", "Allure Mist Black"), (r"allure mist white", "Allure Mist White"), (r"g\.?\s?diffusion", "Gold Diffusion FX"),
                       (r"b\.?\s?diffusion|black diff(usion)?\b", "Black Diffusion FX"), (r"low contrast", "Low Contrast"),
                       (r"black mist", "Black Mist"), (r"pure mist", "Pure Mist")]:
            if re.search(pat, n, re.I):
                return g
        return "Other Diffusion"
    if sub == "polarizers":
        if re.search(r"ultra pola", n, re.I): return "Ultra Pola"
        if re.search(r"rota", n, re.I): return "Rota Pola"
        if re.search(r"circular|\bht\b", n, re.I): return "Circular Polarizer"
        return "Pola"
    if sub == "diopters":
        if re.search(r"split", n, re.I): return "Split Diopter"
        if re.search(r"proxar", n, re.I): return "Proxar"
        m = re.search(r"(\d+)mm", n)
        return f"{m.group(1)}mm Close-Up" if m else "Close-Up"
    if sub == "effects":
        if re.search(r"suede", n, re.I): return "Antique Suede"
        if re.search(r"streak", n, re.I): return "Streak"
        if re.search(r"blocker", n, re.I): return "Light Blocker"
        return "Other Effects"
    if sub == "clear":
        return "Clear" if re.search(r"clear", n, re.I) else "Protectors"
    return None


def strength(n):
    """Density or strength for sorting: '– 09' -> 0.9, '-1/4' -> 0.25."""
    s = re.sub(r"\d+(\.\d+)?\s*[x×]\s*\d+(\.\d+)?|\d+mm|\b4\.5\b|\d+\.?\d*\s*Wh|ND\d+-\d+", " ", n, flags=re.I)
    toks = re.findall(r"\d+/\d+|\d+(?:\.\d+)?", s)
    if not toks:
        return 99.0
    t = toks[-1]
    if "/" in t:
        a, b = t.split("/"); return int(a) / int(b)
    if re.fullmatch(r"0\d", t):
        return int(t) / 10
    return float(t)


def filter_sort_key(sub, n):
    kind = 0 if re.search(r"\bndf\b|nd filter", n, re.I) else 1 if re.search(r"irnd", n, re.I) else 2
    size = SIZE_ORDER.index(_size(n))
    return (kind, strength(n), n) if sub in ("nd", "ndg") else (size, strength(n), n)


def density_sort_key(n):
    return (SIZE_ORDER.index(_size(n)), n.lower())


# ---------------------------------------------------------------- media and card readers
MEDIA_SUBS = [("media", "Media"), ("card_readers", "Card Readers"), ("recorders", "Recorders & Decks"), ("other", "Other")]
MEDIA_ORDER = ["Codex Compact Drive", "AXS", "CFexpress Type B", "CFexpress Type A", "CFast 2.0", "SxS", "XQD", "P2 / expressP2",
               "RED Mini-Mag", "DJI PROSSD", "SSD", "SD", "microSD", "CF", "Multi-card"]


def media_kind(n):
    if re.search(r"reader|dock|station", n, re.I):
        return "card_readers"
    if re.search(r"recorder|player|hvr-m|br-hd50|hyperdeck", n, re.I):
        return "recorders"
    if re.search(r"card|drive|ssd|mag|cfast|cfexpress|sxs|xqd|\bsd\b|p2|\baxs-", n, re.I):
        return "media"
    return "other"


def media_group(n):
    types = []
    for pat, g in [(r"codex", "Codex Compact Drive"), (r"\baxs\b|axs-", "AXS"), (r"cfexpress.*type a|type a", "CFexpress Type A"),
                   (r"cfexpress", "CFexpress Type B"), (r"cfast", "CFast 2.0"), (r"sxs", "SxS"), (r"xqd", "XQD"),
                   (r"p2", "P2 / expressP2"), (r"mini-?mag|redmag", "RED Mini-Mag"), (r"prossd|4d pro ssd", "DJI PROSSD"),
                   (r"micro\s?sd", "microSD"), (r"\bssd\b|\bt5\b", "SSD"), (r"\bsd\b|sdxc|sd card|sd memory|v90", "SD"), (r"\bcf\b", "CF")]:
        if re.search(pat, n, re.I) and g not in types:
            if g == "CFexpress Type B" and "CFexpress Type A" in types:
                continue
            types.append(g)
    if re.search(r"reader", n, re.I) and len(types) > 1:
        return "Multi-card"
    return types[0] if types else "Other"


# ---------------------------------------------------------------- follow focus and lens control, by product type
FF_ORDER = ["Wireless Follow Focus", "Motors", "Motor Controllers", "Zoom Controls", "Mechanical Follow Focus",
            "Ultrasonic Distance Measurement"]


def ff_group(n):
    for pat, g in [(r"ultrasonic|\budm\b|udm-|cine ?tape|distance meas", "Ultrasonic Distance Measurement"),
                   (r"zoom", "Zoom Controls"),
                   (r"hand unit|hi-5|\bwcu|wireless compact unit|\bocu\b|ocu-|operator control|ctrl\.[15]|\bsxu", "Wireless Follow Focus"),  # hand units live with the wireless kits
                   (r"motor kit", "Wireless Follow Focus"),  # a kit of 1-3 motors with its hand unit is a whole system, not motors (Ofir, 20.12)
                   (r"motor controller|\bumc|\bsmc|ria-1|radio interface", "Motor Controllers"),
                   (r"\bmotor\b|cforce|\bclm", "Motors"),
                   (r"\bff-4\b|follow focus (double|one) side|(double|one) side follow focus", "Mechanical Follow Focus")]:
        if re.search(pat, n, re.I):
            return g
    return "Wireless Follow Focus"


# ---------------------------------------------------------------- batteries, chargers and power, by product type
POWER_ORDER = ["V-Mount Batteries", "B-Mount Batteries", "Gold Mount Batteries", "26V & 48V Batteries", "Camera Batteries",
               "NP-F Batteries", "Action Cam & Gimbal Batteries", "Small Battery Packs", "Lead & Gel Batteries",
               "V-Mount Chargers", "B-Mount Chargers", "26V & 48V Chargers", "Camera Battery Chargers", "Action Cam & Gimbal Chargers",
               "Lead & Gel Chargers", "Battery Plates & Adaptors", "AC Power & Power Stations"]


def charger_group(n):
    """Chargers by the battery they charge."""
    for pat, g in [(r"v[- ]?mount|\bd-3004s\b", "V-Mount Chargers"), (r"b-mount", "B-Mount Chargers"),
                   (r"\b(26|48)v\b", "26V & 48V Chargers"), (r"gopro|aadbd|osmo|\bdji\b", "Action Cam & Gimbal Chargers"),
                   (r"\bgel\b|\b(12|24)v\b|mean well", "Lead & Gel Chargers")]:
        if re.search(pat, n, re.I):
            return g
    return "Camera Battery Chargers"


def power_group(n):
    for pat, g in [(r"charger|charging|\bbc-u1\b|\bbc-qm1\b|\bac-vl1\b|\bd-3004s\b|\bsc-302s\b|\bca-930\b|\blc-e6\b|\bvw-ad20\b|\bde-a20\b|aadbd", "Chargers"),
                   (r"ac power pack|power station|\bups\b|vertex", "AC Power & Power Stations"),
                   (r"\b(26|48)v\b|mega battery", "26V & 48V Batteries"),
                   (r"plate|adaptor|adapter", "Battery Plates & Adaptors"),
                   (r"b-mount|\bbm-hv", "B-Mount Batteries"),
                   (r"gold mount", "Gold Mount Batteries"),
                   (r"v-mount", "V-Mount Batteries"),
                   (r"\bnp-f\d|l-series", "NP-F Batteries"),
                   (r"gopro|insta360|\btb50\b|\bwb37\b|osmo", "Action Cam & Gimbal Batteries"),
                   (r"\b12v\b|\b24v\b|\bgel\b", "Lead & Gel Batteries"),
                   (r"\batto\b|li-ion 11\.1v|\bpack\b", "Small Battery Packs")]:
        if re.search(pat, n, re.I):
            return charger_group(n) if g == "Chargers" else g
    return "Camera Batteries"


# ---------------------------------------------------------------- wireless video
def is_txrx(sub_id, n):
    if sub_id != "wireless_video":
        return False
    if re.search(r"director|serv|vidiu|link|antenna|ab4000|pyro 7", n, re.I):
        return False
    return bool(re.search(r"bolt|cosmo|mars|pyro|syscom|cineview|wireless video|transmitter|transmission|connex|meridian|vrriis|ab512", n, re.I))



def wl_kit(n):
    """a wireless video item whose make-up its name fixes (Ofir 28.12): a transmitter or a receiver alone, or a kit named N:M or
    "Nx TX + Mx RX". Counted as plain pieces, with no TX/RX choice; returns {"t": transmitters, "r": receivers} per piece, or None"""
    if re.search(r"\brec(?:ei|ie)ver\b", n, re.I) and not re.search(r"transmitter|\bkit\b|\bset\b", n, re.I):
        return {"t": 0, "r": 1}
    if re.search(r"\btransmitter\b", n, re.I) and not re.search(r"receiver|\bkit\b|\bset\b|system|combo kit", n, re.I):
        return {"t": 1, "r": 0}
    m = re.search(r"(\d+)\s*[*x]?\s*TX\b.*?(\d+)\s*[*x]?\s*RX\b", n, re.I) or re.search(r"(?<![\d.])(\d)\s*:\s*(\d)(?![\d.])", n)
    return {"t": int(m.group(1)), "r": int(m.group(2))} if m else None

# ---------------------------------------------------------------- cameras
SENSOR_LABEL = {"FF": "Full frame", "LF": "Large format", "S35": "Super 35", "S16": "Super 16", "MFT": "Micro Four Thirds",
                "MF": "Medium format", "2/3": '2/3" (B4)', "fixed": "Fixed lens", "APS-C": "APS-C / Super 35"}
CAMERAS = [  # (pattern, sensor, film)
    (r"ALEXA MINI LF", "LF"), (r"ALEXA 35", "S35"), (r"ALEXA MINI", "S35"), (r"AMIRA|ALEXA PLUS|ALEXA EV|ALEXA Classic", "S35"),
    (r"ARRIFLEX 416|ARRIFLEX 16 SR", "S16"), (r"ARRIFLEX 435", "S35"), (r"VENICE|BURANO|Rialto", "FF"), (r"FX30", "S35"), (r"FX9|FX6|FX3|ILME-FX2|FR7", "FF"),
    (r"FS7|FS5|PMW-F55|PMW-F5\b|PMW-F3|FS700", "S35"), (r"HELIUM|KOMODO|DRAGON", "S35"), (r"VARICAM|EVA1", "S35"),
    (r"C500 Mark II|C400|EOS C80", "FF"), (r"C300|C70\b", "S35"), (r"URSA MINI PRO", "S35"), (r"PYXIS (12K|6K)", "FF"),
    (r"Pocket (Cinema Camera )?4K", "MFT"), (r"Pocket (Cinema Camera )?6K", "S35"), (r"Micro Cinema Camera|Micro Studio Camera", "S16"),
    (r"GFX", "MF"), (r"Ronin 4D", "FF"), (r"BGH1|GH5S", "MFT"), (r"BS1H|S1H", "FF"), (r"A7S|A7 |A7$|ALPHA A7", "FF"),
    (r"5D MARK", "FF"), (r"CANON D7", "APS-C"), (r"PHANTOM FLEX|MIRO M320", "S35"),
    (r"PXW-X400|PMW-400|PDW-[78]00|DVW-970|HSC-300|AG-HPX500|DSR-450", "2/3"),
    (r"PXW-X70|Z90|Z150|CX350|PX270|UX180|DVX-200|AC160|HMC154|X180|PMW-100|TM900|HC-|Osmo|GOPRO|GoPro|INSTA360|OZO|360RIZE|"
     r"3DA1|BRC-|AW-UE|MARSHALL|LAWMATE|ZV-1|MISSION 1", "fixed"),
    # the stills and newer cinema cameras of Different's list (26.11)
    (r"V-Raptor 8K VV", "LF"), (r"\bFX5\b|\bC50\b|\bC80\b|\bS1 ?II|\bS5\b|\bS5 ?IIx?\b|EOS R5|EOS R6|EOS R8\b|\ba7R ?V\b", "FF"),
    (r"X-H2S|X-T50|X-T5\b|X-S20|X-T30|EOS R50|EOS R7\b|EOS R10\b", "APS-C"), (r"\bGH[67]\b|\bGH5 II\b|\bG9\b|DC-G9|\bG9 II\b", "MFT"),
    # AG's cameras (19.12)
    (r"C100 Mark II", "S35"), (r"AG-CX10|HDC-HS|HDR-XR|DJI Pocket 2|Spy HD Camera|PXW-X160|Sony NX30", "fixed"),
]


CAMERA_MEDIA = [  # (pattern, preferred card types in order)
    (r"ALEXA MINI LF|ALEXA 35", ["Codex Compact Drive"]), (r"ALEXA MINI|AMIRA", ["CFast 2.0"]), (r"ALEXA PLUS|ALEXA EV|ALEXA Classic", ["SxS"]),
    (r"VENICE|Rialto", ["AXS", "SxS"]), (r"BURANO", ["CFexpress Type B"]), (r"FX9", ["XQD", "CFexpress Type B"]),
    (r"FX6|FX3|FX30|\bFX5\b|ILME-FX2|A7S MARK III|A7 IV|\bFR7\b", ["CFexpress Type A", "SD"]), (r"FS7(?!\d)", ["XQD"]), (r"FS5|FS700|EVA1|C70|EOS C80|BGH1|BS1H|S1H|GH5S|ALPHA A7|A7S|ZV-1", ["SD"]),
    (r"PMW-F55|PMW-F5\b|PMW-F3", ["SxS", "AXS"]), (r"HELIUM|DRAGON", ["RED Mini-Mag"]), (r"KOMODO", ["CFast 2.0"]),
    (r"VARICAM|AG-HPX500", ["P2 / expressP2"]), (r"C300 Mark II", ["CFast 2.0"]), (r"EOS C300", ["CF"]),
    (r"C500 Mark II|C400", ["CFexpress Type B"]), (r"URSA MINI PRO|Pocket Cinema|Blackmagic Pocket", ["CFast 2.0", "SD"]), (r"Micro Cinema", ["SD"]),
    (r"PYXIS|GFX", ["CFexpress Type B"]), (r"Ronin 4D", ["DJI PROSSD", "CFexpress Type B", "SSD"]), (r"5D MARK|CANON D7", ["CF"]),
    (r"PXW-X400|PMW-400", ["SxS"]), (r"PMW-100", ["SxS", "SD"]), (r"PXW-X1[68]0", ["SxS", "XQD", "SD"]),  # Sony's X180/X160 sheet: SxS, XQD (QDA-EX1), SDXC (MEAD-SD02)
    (r"PXW-X70|Z90|Z150|CX350|PX270|UX180|DVX-200|AC160|HMC154|TM900|HC-", ["SD"]),
    (r"GOPRO|GoPro|INSTA360|Osmo|MISSION 1", ["microSD"]),
    (r"C100 Mark II|AG-CX10|HDC-HS|Sony NX30|\bA7 III\b", ["SD"]), (r"DJI Pocket 2|Spy HD Camera", ["microSD"]),
    (r"V-Raptor", ["CFexpress Type B"]), (r"\bC50\b|EOS R5|X-H2S|\bS1 ?II|\bGH[67]\b", ["CFexpress Type B", "SD"]), (r"\ba7R ?V\b", ["CFexpress Type A", "SD"]),
    (r"\bC80\b|\bS5|EOS R6|EOS R8\b|EOS R7\b|EOS R10\b|EOS R50|X-T50|X-T5\b|X-S20|X-T30|\bG9|\bGH5 II\b", ["SD"]),
]


def camera_meta(cat_id, sub_id, n):
    if cat_id != "camera" or re.search(r"controller", n, re.I):
        return None
    for pat, sensor in CAMERAS:
        if re.search(pat, n, re.I):
            media = next((m for p2, m in CAMERA_MEDIA if re.search(p2, n, re.I)), [])
            return {"sensor": sensor, "label": SENSOR_LABEL[sensor], "lensCheck": sensor != "fixed",
                    "film": bool(re.search(r"ARRIFLEX|416", n)), "media": media,
                    "wireless": sub_id not in ("action_360", "ptz", "mini", "compact") and not re.search(r"gopro|insta360|osmo|mission 1", n, re.I)}
    return None


# ---------------------------------------------------------------- lenses
def _norm(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())


S = lambda *f: [str(x) for x in f]
SETS = {  # normalized original name -> focal lengths, stop, coverage, squeeze, sku, note  (from each product page)
    "utopia": {
        "COOKE S6i ANAMORPHIC T2.3 Lens set": dict(f=S(32, 40, 50, 75, 100), t="T2.3", c="S35", sq="2x", sku="LNS-CAS"),
        "Atlas Orion ANAMORPHIC T2 Lens set": dict(f=S(32, 40, 50, 65, 80, 100), t="T2", c="S35", sq="2x", sku="LNS-OAS"),
        "Atlas Orion Silver Edition SE ANAMORPHIC T2 Lens set": dict(f=S(32, 40, 50, 65, 80, 100), t="T2", c="S35", sq="2x", sku="LNS-SES"),
        "BLAZAR CATO Full-Frame 2x Anamorphic 4-Lens Set PL-Mount": dict(f=S(40, 55, 85, 125), t="T2–T4", c="FF", sq="2x", sku="LNS-CTS"),
        "Viltrox EPIC T2 1.33x Full-Frame Anamorphic 7-Lens Set PL-Mount": dict(f=S(25, 35, 50, 75, 100), t="T2", c="FF", sq="1.33x", sku="LNS-VLS", note="65 and 135mm are listed separately"),
        "BLAZER LENS Remus Full-Frame 1.5x Anamorphic Full Lens Set PL-Mount": dict(f=S(33, 45, 50, 65, 85, 100, 125), t="T2–T4", c="FF", sq="1.5x", sku="LNS-RMS"),
        "ZEISS Supreme Prime Radiance Diamond 5-Lens Set PL-Mount": dict(f=S(21, 29, 40, 65, 100), t="T1.5", c="FF", sku="LNS-SSU"),
        "ZEISS Supreme Prime Radiance Diamond 6-Lens Set PL-Mount": dict(f=S(18, 25, 35, 50, 85, 135), t="T1.5", c="FF", sku="LNS-BSU"),
        "SIRUI Anamorphic Prime LENSES 1.33X - 24, 35, 50, 75mm T1.8/2.8 E-Mount": dict(f=S(24, 35, 50, 75), t="T1.8–T2.8", c="S35", sq="1.33x", note="Sirui lists the 35mm for MFT"),   # "The lens set covers S35 sensors" (store.sirui.com, Data Research 28.12)
        "NISI ATHENA PRIME T2.4/1.9 Full-Frame 8-Lens Set PL-Mount": dict(f=S(14, 18, 25, 35, 40, 50, 85, 135), t="T1.9–T2.4", c="FF", sku="LNS-ATS"),
        "SONY FE GM FF E-Mount PRIME LENSES": dict(f=S(14, 24, 35, 50, 85, 100, 135), t="f/1.2–f/2.8", c="FF"),  # the set's page lists the 7 (28.12.26)
        "NISI AUREUS PRIME T1.4 Full-Frame 5-Lens Set PL-Mount": dict(f=S(18, 24, 35, 50, 85), t="T1.4", c="FF", sku="LNS-ARS"),
        "Schneider ISCO4all Lens Set - 43, 58, 85mm & 54mm CU-1 X1.5 T/2.4 EF-Mount": dict(f=S(43, 58, 85), t="T2.4", c=None, sq="1.5x", note="plus 54mm CU-1 close-up"),
        "LAOWA Nanomorph S35 Anamorphic Prime 5-Lens Kit": dict(f=S(27, 35, 50, 65, 80), t="T2.4–T2.8", c="S35", sq="1.5x", sku="LNS-LAS"),
        "COOKE S4\\i T2 Prime Lens Set": dict(f=["18", "25", "32", "35/40", "50", "75", "100"], t="T2", c="S35", sku="LNS-S4i"),
        "CINESCOPE LEICA R Prime FF PL-Mount Lens Set of 10": dict(f=S(19, 24, 28, 35, 50, 60, 80, 90, 100, 135), t="T1.5–T2.9", c="FF", sku="LNS-LR"),
        "LEICA Summicron-C T2 Prime Lens Set": dict(f=S(18, 25, 35, 50, 75, 100), t="T2", c="S35", sku="LNS-LEI"),
        "LEICA Summilux-C T1.4 Prime Lens Set": dict(f=S(18, 21, 25, 29, 35, 40, 50, 65, 75, 100), t="T1.4", c="S35", sku="LNS-LLUX"),
        "TRIBE7 BLACKWING7 T1.9 Lens Set": dict(f=S(20.7, 27, 37, 47, 57, 77, 107, 137), t="T1.9", c="FF", sku="LNS-BWS"),
        "SONY CineAlta 4K Lens Set": dict(f=S(20, 25, 35, 50, 85, 135), t="T2", c="S35", sku="LNS-SON"),
        "ARRI Master Prime T1.3 Lens Set": dict(f=S(14, 18, 25, 35, 50, 75, 100), t="T1.3", c="S35", sku="LNS-MPS"),
        "ZEISS Ultra Prime T1.9 Lens Set": dict(f=S(16, 20, 24, 28, 32, 40, 50, 85, 100, 135), t="T1.9", c="S35", sku="LNS-UPK"),
        "ZEISS High Speed Prime T1.3 Lens Set": dict(f=S(18, 25, 35, 50, 85), t="T1.3", c="S35", sku="LNS-PS", note="a 135mm Standard Speed (T2.1) can be added"),
        "ZEISS Super16 ArriFlex and Ultra Primes Mix Set T1.3": dict(f=S(6, 9.5, 12, 16, 25, 50), t="T1.3", c="S16", sku="LNS-SU16"),
        "ELITE Super16 OPTAR Primes Set T1.3": dict(f=S(8, 9.5, 12, 16, 25, 50), t="T1.3", c="S16", sku="LNS-PS16"),
        "ZEISS Compact Prime Super Speed T1.5 Lens set PL/ EF/E Mount": dict(f=S(35, 50, 85), t="T1.5", c="FF", sku="LNS-SPR", note="a 15mm CP.2 (T2.9) can be added"),
        "ZEISS Compact Prime CP.3 Lens Set PL/EF/E Mount": dict(f=S(18, 25, 35, 50, 85), t="T2.1–T2.9", c="FF", sku="LNS-CP3B", note="15, 21, 28, 100, 135mm optional"),
        "ZEISS Compact Prime CP.3 XD Lens Set PL-Mount": dict(f=S(18, 25, 35, 50, 85), t="T2.1–T2.9", c="FF", sku="LNS-CP3X"),
        "CANON FD Prime 9 Lens Set": dict(f=S(14, 20, 24, 28, 35, 55, 85, 100, 135), t="T1.3–T2.9", c="FF", sku="LNS-FDLS"),
        "ZEISS Nano Prime Lens Set E-Mount": dict(f=S(18, 24, 35, 50, 75, 100), t="T1.5", c="FF", sku="LNS-NPS"),
        "CANON V35 Prime 7 Lens Set": dict(f=S(14, 20, 24, 35, 50, 85, 135), t="T1.3–T3.1", c="FF", sku="LNS-V35S"),
        "ZEISS Compact Prime CP.2 Lens Set PL Mount": dict(f=S(18, 25, 35, 50, 85), t="T2.1–T3.6", c="FF", sku="LNS-CPS", note="18mm covers APS-H only"),
        "ZEISS Standard Prime T2.1 Lens Set": dict(f=S(16, 20, 24, 32, 40, 50, 85, 100), t="T2.1", c="S35", sku="LNS-SPS"),
        "COOKE Panchro Prime Lens Set": dict(f=S(18, 25, 32, 40, 50, 75, 100), t="T2.2–T2.8", c="FF", sku="LNS-PCR"),
        "CENTURY Swing&Shift Lens set PL Mount": dict(f=S(24, 35, 55, 75, 105), t=None, c=None, sku="LNS-SSL"),
        "IRON GLASS MKII FF 8-Lens Prime Set": dict(f=S(16, 20, 28, 37, 50, 58, 85, 135), t="T2.1–T3.6", c="FF", sku="LNS-IGM2"),
        "COOKE SP3 Full-Frame 6-Lens Prime Set": dict(f=S(18, 25, 32, 50, 75, 100), t="T2.4", c="FF", sku="LNS-CSS"),
        "DZOFilm Thypoch Simera-C T1.5 Cine 5-Lens Kit": dict(f=S(21, 28, 35, 50, 75), t="T1.5", c="FF", sku="LNS-TSS"),
        "ARRI Signature Prime LPL-Mount Lens Set OF 8": dict(f=S(18, 25, 35, 47, 58, 75, 95, 125), t="T1.8", c="LF", sku="LNS-SGN8"),
        "Sigma CINE FF High Speed Prime PL-Mount Lens set": dict(f=S(14, 20, 24, 28, 35, 40, 50, 85, 105, 135), t="T1.5–T2", c="FF", sku="LNS-SGPL"),
        "DZOFilm Set of 8 VESPID FF PL-Mount Prime Lenses": dict(f=["16", "25", "35", "50", "75", "90 macro", "100", "125"], t="T2.1–T2.8", c="FF", sku="LNS-VSET"),
        "LEICA Cine M 0.8 7-Lens Set M-Mount": dict(f=S(21, 24, 28, 35, 50, 75, 90), t="f/1.4–f/2", c="FF", sku="LNS-M8S"),
        "Dulens APO Mini Prime T2.4/T2.6 SET": dict(f=S(21, 31, 43, 58, 85), t="T2.4–T2.6", c="FF"),
        "TOKINA SET OF 7 Prime Vista - 18, 25, 35, 50, 85, 105, 135mm/ All T1.5 FF PL-Mount": dict(f=S(18, 25, 35, 50, 85, 105, 135), t="T1.5", c="FF"),
        "TOKINA SET OF 4 Prime Vista - 21, 29, 40, 65mm/ All T1.5 FF PL-Mount": dict(f=S(21, 29, 40, 65), t="T1.5", c="FF"),
        "LAOWA Venus Optics Ranger Full Frame Cine PL SET": dict(f=["16-30", "28-75", "75-180"], t="T2.9", c="FF"),
    },
    "ag": {  # from each set's page on agcampro.com (19.12.26); CP.3 stop from ZEISS
        "Cooke SP3 Full-Frame 6-Lens Prime Set (Sony E)": dict(f=S(18, 25, 32, 50, 75, 100), t="T2.4", c="FF"),
        "ZEISS High Speed Prime T1.3 Lens set": dict(f=S(18, 25, 35, 50, 85), t="T1.3", c="S35", fd="80"),
        "ZEISS CP.3 5-Lens Set (Canon EF Mount)": dict(f=S(25, 35, 50, 85, 135), t="T2.1", c="FF"),
        "DZOFilm Arles FF/VV Prime Cine 5-Lens Set (ARRI PL)": dict(f=S(25, 35, 50, 75, 100), t="T1.4", c="FF", fd="95"),
        "Sigma T1.5 Cine FF High-Speed Art Prime 6-Lens Set (PL, Feet)": dict(f=S(24, 35, 40, 50, 85, 135), t="T1.5–T2", c="FF", fd="95"),
        "Fujinon MK18-55 & MK50-135 T2.9 Cine-Style Lens Kit (E-Mount)": dict(f=["18-55", "50-135"], t="T2.9", c="S35", fd="85"),
        "DZOFilm Catta Ace FF 35-80 & 70-135mm T2.9 Zoom Lens Bundle (PL/EF)": dict(f=["35-80", "70-135"], t="T2.9", c="FF"),
    },
    "glikson": {  # from each set's page on arielglikson.com (19.12.26); CP.3 stop from ZEISS
        "Zeiss CP.3 21/35/50/85 mm (Full Frame - EF Mount)": dict(f=S(21, 35, 50, 85), t="T2.1", c="FF"),
        "Cooke Mini S4i Set T2.8 (Super 35 - PL Mount)": dict(f=S(18, 25, 32, 50, 75, 100), t="T2.8", c="S35"),
        "Zeiss Super Speed Mark ll T1.3 (Super 35 - PL Mount)": dict(f=S(18, 25, 35, 50, 85), t="T1.3", c="S35"),
        # the page's Short Description lists the lenses (28.12.26)
        "Leica M0.8 Lens Set (Full Frame - Leica M Mount)": dict(f=S(21, 28, 35, 50, 75, 90), t="f/0.95–f/2", c="FF"),
        "Lomo Prime Lenses Set (Super 35 - PL Mount)": dict(f=S(18, 22, 28, 35, 50, 75, 100, 200), c="S35", note="the page: fastest stop T2.2"),
        "XEEN CF Lens Set T1.5 Full Frame (Full Frame - PL Mount)": dict(f=S(16, 24, 35, 50, 85), t="T1.5", c="FF"),
        "Atlas Mercury Anamorphic 1.5x Full-Frame": dict(f=S(36, 42, 72), t="T2.2", c="FF", sq="1.5x"),   # the page now lists "36, 42, 72 mm" (28.12.26)
    },
    "different": {  # from each set's page on diff-e-rent.com (26.11.26); sets whose page doesn't list the lenses are left out
        "DZOFILM Vespid FF Lens set of 7 (PL mount)": dict(f=["25", "35", "50", "75", "90 macro", "100", "125"], t="T2.1–T2.8", c="FF"),
        # sets whose page lists the lenses (28.12.26, ACC Boss: sets in Find a lens)
        # read from the house's own photo (the lens caps, 1600px original; 28.12.26). Stops as the singles' names and the makers give them
        "SLR Magic APO- MicroPrime CINE Set of 4": dict(f=S(25, 32, 50, 85), note="from the house's photo (the barrels); the same four rented as singles"),
        "Carl Zeiss uncoated B Speed lens Lens set of 5": dict(f=S(18, 25, 35, 50, 85)),   # the house, 28.12.2026
        "Mamiya Sekor c Y.B lens set of 5": dict(f=S(35, 45, 55, 80, 150), t="f/2.8–f/4", c="MF", note="from the house's photo (the caps); the 80 is the Macro"),
        "S.M Helios set of 7 lenses - PL mount": dict(f=S(20, 28, 37, 58, 85, 135, 250), t="f/1.5–f/3.5", c="FF", note="Mir-20M, Mir-10A, Mir-1V, Helios-44-2, Helios-40-2, Tair-11A, Jupiter-36B"),   # six from the house's photo (the caps); the 7th, the Jupiter-36B 250mm, the house, 28.12.2026
        # the lenses of the sets whose page doesn't list them: the house, 28.12.2026 (its own set records). Stops as the name, the house's singles or the maker give them
        "Cooke s4 Set of 10 Lenses": dict(f=S(18, 25, 27, 32, 40, 50, 65, 75, 100, 135), t="T2", c="S35"),   # T2: Cooke, every S4/i
        "Carl Zeiss High Speed T1.3 5 lens set": dict(f=S(18, 25, 35, 50, 85), t="T1.3", c="S35"),
        "Rokinon XEEN CF Pro 5-Lens PL-Mount Cine Lens": dict(f=S(16, 24, 35, 50, 85), t="T1.5–T2.6", c="FF"),   # stops: the house's XEEN CF singles
        "Set of 4 DZOFilm Arles T1.4 FF/VV Prime (ARRI PL)": dict(f=S(25, 35, 50, 75), t="T1.4", c="FF"),
        "Cooke Panchro TLS 7 Lens Set": dict(f=S(18, 25, 32, 40, 50, 75, 100), c="FF"),   # coverage as COVERAGE_RULES gave it before
        "IronGlass Carl Zeiss Jena Rehoused Lens set of 6": dict(f=S(20, 28, 35, 50, 80, 120), c="FF"),
        "Richard Gale optics Dog Schidt TRUMP Lenses set": dict(f=S(38, 58, 88)),
        "NiSi ATHENA PRIME T2.4/1.9 Full-Frame 5-Lens Kit PL Mount": dict(f=S(14, 25, 35, 50, 85), t="T1.9–T2.4", c="FF"),
        "Samyang Cine V-AF Lens Set Of 5": dict(f=S(24, 35, 45, 75, 100), t="T1.9–T2.3", c="FF"),
        "Samyang UMC Lens Set of 4": dict(f=S(24, 35, 50, 85), t="f/1.4", c="FF"),
        "CPT superscope Probe lens kit": dict(f=S(8, 15, 20, 32, 40, 60), note="probe with an 8mm waterproof housing"),
        "Laowa 24mm T8 2X Macro Pro2be 3 Lens set": dict(f=S(24), n=3, t="T8", c="FF", note="3 probe modules on one PL base: direct view, 35° and 90° periscope"),
        "IronGlass Cinemod Soviet lens set of 6": dict(f=S(20, 28, 37, 58, 85, 135), t="f/2–f/3.5", c="FF"),
        "Carl Zeiss Contax lens set of 6 - P.BS": dict(f=S(21, 28, 35, 50, 85, 135), t="f/1.4–f/2.8", c="FF"),   # the 35, the house, 28.12.2026
        "Canon FD Lens Set Of 3 Simmod EF Mount": dict(f=S(24, 35, 50), t="f/1.2–f/2.8", c="FF"),
        "Cooke s4 Set of 6 Lenses": dict(f=S(18, 25, 32, 50, 75, 100), t="T2", c="S35"),
        "Veydra set of 4 lenses E mount": dict(f=S(25, 35, 50, 85), t="T2.2", c="S35"),
        "ZEISS Standard Lens Set of 8": dict(f=S(24, 28, 32, 40, 50, 85, 100, 135), t="T2.1", c="S35"),
        "Thypoch Simera-C T1.5 Cine Lens set of 5 (Leica M)": dict(f=S(21, 28, 35, 50, 75), t="T1.5", c="FF"),
        "Schneider Xenon FF Lens Set Of 6": dict(f=S(18, 25, 35, 50, 75, 100), t="T2.1–T2.4", c="FF"),
        "DZOFilm Catta Zoom FF 3 lens set E-Mount": dict(f=["18-35", "35-80", "70-135"], t="T2.9", c="FF"),
        "DZOFilm Catta ACE Zoom FF 3 lens set PL/EF-Mount": dict(f=["18-35", "35-80", "70-135"], t="T2.9", c="FF"),
        "Carl Zeiss CP3 Lens Set Of 5": dict(f=S(18, 25, 35, 50, 85), t="T2.1–T2.9", c="FF"),
        "Carl Zeiss Nano Primes lens set of 6": dict(f=S(18, 24, 35, 50, 75, 100), t="T1.5", c="FF"),
        "Cooke SP3 Lens set of 5": dict(f=S(25, 32, 50, 75, 100), t="T2.4", c="FF"),
        "Zeiss Ultra Prime Lens Set of 6": dict(f=S(16, 24, 32, 50, 65, 85), t="T1.9", c="S35"),
        "Angenieux EZ 1+2 S35 Zoom lenses EF mount": dict(f=["15-40", "30-90"], t="T2", c="S35"),
        "Angenieux EZ 1+2 S35 Zoom lenses PL Mount": dict(f=["15-40", "30-90"], t="T2", c="S35"),
        "Angenieux Angenieux EZ 1+2 Full-Frame EF Mount": dict(f=["22-60", "45-135"], t="T3", c="FF"),
        "Angenieux EZ 1+2 Full-Frame Zoom Lenses PL Mount": dict(f=["22-60", "45-135"], t="T3", c="FF"),
        "Angenieux EZ 1+2 Full-Frame Zoom Lenses EF Mount": dict(f=["22-60", "45-135"], t="T3", c="FF"),
        "Angenieux Optimo DP Rouge Zoom lens kit": dict(f=["16-42", "30-80"], t="T2.8", c="S35"),
        "Fujinon Cabrio Zoom 14-35mm 19-90mm lens set": dict(f=["14-35", "19-90"], t="T2.9", c="S35"),
        "DZO pictor zoom s35 lens set 20-55 & 50-125": dict(f=["20-55", "50-125"], t="T2.8", c="S35"),
        "Blazar Remus 1.5x Anamorphic lens set of 4": dict(f=S(33, 45, 65, 100), t="T2–T2.8", c="FF", sq="1.5x"),
        "Blazar remus 1.5x Anamorphic lens set of 3": dict(f=S(45, 65, 100), t="T2–T2.8", c="FF", sq="1.5x"),
        "Blazar Great Joy 1.8x Anamorphic Lens set of 3": dict(f=S(35, 50, 85), t="T2.9", c="FF", sq="1.8x"),
        "Laowa Nanomorph S35 Anamorphic lens set of 3 (canon RF, blue)": dict(f=S(27, 35, 50), t="T2.4–T2.8", c="S35", sq="1.5x"),
        "Kowa 2x Anamorphic lens set of 4": dict(f=S(40, 50, 75, 100), t=None, c=None, sq="2x"),
        "Schneider ISCO4all Lens Set": dict(f=S(43, 58, 85), t="T2.4", c=None, sq="1.5x"),
        "Richard Gale optics Clavius lens set of 5": dict(f=S(22, 28, 38, 58, 88), t="f/2", c="FF", note="22mm is a wide angle adapter"),
        "DZO Gnosis Macro Lens Set Of 4": dict(f=S(24, 32, 65, 90), t="T2.8", c="FF"),
        "Nikon Nikkor AI set of 5 lenses converted EF mount": dict(f=S(24, 35, 50, 85, 135), t="f/2–f/2.8", c="FF"),
        "Helios Cinemod Soviet lens set of 7 EF Mount": dict(f=S(20, 28, 35, 50, 58, 85, 135), t="f/1.7–f/3.5", c="FF"),
        "Carl Zeiss ZE Classic lens set y.r": dict(f=S(21, 35, 50, 85, 100), t="f/1.4–f/2.8", c="FF"),
        "Carl Zeiss ZE Classic lens set a.r": dict(f=S(18, 25, 35, 50, 85, 100), t="f/1.4–f/3.5", c="FF"),
        "Mamiya Sekor C Lens Set Of 7": dict(f=S(35, 45, 55, 70, 80, 110, 150), t="f/2.8–f/3.5", c="MF"),
        "Leica R P+S Technik Lens Set Of 6": dict(f=S(19, 28, 35, 50, 80, 135), t="T1.4–T2.9", c="FF"),
        "Canon FD Lens Set Of 6 Simmod EF Mount": dict(f=S(17, 24, 35, 50, 85, 100), t="f/1.2–f/4", c="FF"),
        "Minolta Rokkor 11 Lens set": dict(f=S(16, 20, 24, 28, 35, 50, 58, 85, 100, 135, 200), t="f/1.2–f/3.5", c="FF"),
        "Carl Zeiss Jena Lens set of 5 EF Mount": dict(f=S(20, 35, 50, 80, 135), t="f/1.8–f/3.5", c="FF"),
        "Canon FD Lens Set Of 5 Rehoused PL Mount": dict(f=S(20, 24, 35, 50, 85), t=None, c="FF"),
        "Canon FD Lens Set Of 8 Rehoused PL Mount": dict(f=S(14, 20, 24, 28, 35, 50, 85, 135), t="T1.3–T2.9", c="FF", fd="95"),
        "Leica R CineMod Lens Set of 6 EF mount": dict(f=S(19, 24, 28, 35, 50, 90), t="f/2–f/2.8", c="FF"),
        "SIGMA DG DN C E MOUNT Lens Set of 8": dict(f=S(17, 20, 24, 35, 45, 50, 65, 90), t="f/2–f/4", c="FF"),
        "Sigma DG DN Art lens set of 5 ( SONY E )": dict(f=S(20, 28, 35, 50, 85), t="f/1.2–f/1.4", c="FF"),
        "Sony GM Lens Set Of 4": dict(f=S(24, 35, 50, 85), t="f/1.2–f/1.4", c="FF"),
        "Sony GM Lens Set Of 6": dict(f=S(14, 24, 35, 50, 85, 135), t="f/1.2–f/1.8", c="FF"),
        "Sigma Art Set Of 6 Lenses EF mount HSM": dict(f=S(20, 28, 35, 50, 85, 135), t="f/1.4–f/1.8", c="FF"),
        "Sigma Art lens set of 5 EF HSM": dict(f=S(20, 28, 35, 50, 85), t="f/1.4", c="FF"),
        "DJI DL Lens Set Of 5": dict(f=S(18, 24, 35, 50, 75), t="f/1.8–f/2.8", c="FF"),
        "IronGlass Cinemod Soviet lens set of 7": dict(f=S(16, 20, 28, 37, 58, 85, 135), t="f/2–f/3.5", c="FF"),  # scan 15.12 (20.12.26)
        "SONY GM A.M Lens set of 6": dict(f=S(16, 20, 35, 50, 85, 90), t="f/1.2–f/2.8", c="FF"),
        "Sony GM NIMGO lens Set of 7": dict(f=S(14, 20, 24, 35, 50, 85, 100), t="f/1.4–f/2.8", c="FF"),
    },
    "fitussi": {
        "Leitz Summilux C Set": dict(f=S(18, 21, 25, 35, 40, 50, 75, 100, 135), t="T1.4", c="S35"),
        "ARRI SIGNATURE PRIME SET": dict(f=S(18, 25, 35, 47, 75, 125), t="T1.8", c="LF"),
        "COOKE S4i PRIME LENSES": dict(f=S(18, 25, 32, 40, 50, 75, 100), t="T2", c="S35"),
        "ULTRA PRIME SET": dict(f=S(16, 20, 24, 28, 32, 40, 50, 65, 85), t="T1.9", c="S35"),
        "ZEISS High Speed MKIII + S.S TLS": dict(f=S(18, 25, 28, 35, 40, 50, 85, 100), t="T1.3–T2.1", c="S35", note="28, 40, 100mm are Standard Speed T2.1"),
        "Atlas Orion ANAMORPHIC 7 lens set": dict(f=S(25, 32, 40, 50, 65, 80, 100), t="T2", c="S35", sq="2x"),
        "Sigma FF High-Speed Prime T1.5 SET": dict(f=S(14, 20, 24, 35, 50, 65, 85, 105, 135), t="T1.5–T2", c="FF"),
        "NiSi ATHENA PRIME T2.4/1.9 FF 8 Lens Set PL": dict(f=S(14, 18, 25, 35, 40, 50, 85, 135), t="T1.9–T2.4", c="FF"),
        "ZEISS STANDARD SPEED SET": dict(f=S(20, 28, 40), t="T2.1", c="S35"),
        "ZEISS Super16 ArriFlex Set T1.3": dict(f=S(9.5, 12, 16, 25, 50), t="T1.3", c="S16"),
        "Cooke SP3 FF 6 Lens Set": dict(f=S(18, 25, 32, 50, 75, 100), t="T2.4", c="FF"),
        "Laowa Ranger FF 3 Lens Kit 16-30mm/28-75mm/75-180mm/T2.9": dict(f=["16-30", "28-75", "75-180"], t="T2.9", c="FF"),
        "TOKINA VISTA PRIME T1.5 SET": dict(f=S(18, 25, 35, 50, 85), t="T1.5", c="FF"),  # scan 15.12, from Fitussi's page (20.12.26)
        "CARL ZEISS SLR PRIME LENSES SET": dict(f=S(21, 35, 50, 85), t="f/1.4–f/2.8", c="FF"),
        "SAMYANG EF PRIME SET": dict(f=S(14, 24, 35, 50, 85), t="f/1.5–f/3.1", c="FF"),
        "ZEISS MILVUS 21,35,50,85 MM EF Set": dict(f=S(21, 35, 50, 85), t="f/1.4–f/2.8", c="FF"),
        "ZEISS HIGH SPEED MARK III SET": dict(f=S(18, 25, 35, 50, 85), t="T1.3", c="S35"),
    },
}
SETS_N = {h: {_norm(k): v for k, v in d.items()} for h, d in SETS.items()}

COVERAGE_RULES = [  # (pattern on name, coverage, note)
    (r"EZ-[12]\b.*\bFF\b", "FF", None),   # the FF versions (EZ-1 45-135, EZ-2 22-60): the name says FF (ACC Boss 28.12)
    (r"EZ-[123]", "S35", "FF with the FF rear group"),
    (r"Super ?16|\bS16\b|10\.6-180", "S16", None),
    (r"MFT|Micro 4/3|Leica DG|Panasonic DG|Lumix G", "MFT", None),
    (r"\bGF\b|GFX|Fujinon GF", "MF", None),
    (r"EF-S|RF-S|\bDC\b|\bDX\b|Samyang 16mm T2\.2|E-Mount 18-105|E-Mount 18-200|AF 13mm|Argus 33mm|E-Mount 12mm|EF-Mount 16mm|EF 11-16|"
     r"CINEMA 11-16|Cinema 11-16", "APS-C", None),
    (r"\bS35\b|Super ?35", "S35", None),   # the name says Super 35: before the FF makers (Laowa Nanomorph S35 for Sony FE; 28.12)
    # the maker says Super 35 (Data Research 28.12): Fujinon MK ("Super 35mm / APS-C", fujifilm.com/us/en/business/cine-and-broadcast/cine-lens/mk),
    # Tokina Cinema 11-20 ("Super35 sensor coverage", tokinacinema.com/11-20mm-t29), Sony PZ 18-110 ("For professional Super 35mm/APS-C production", sony.co.uk selp18110g),
    # Sirui 1.33x set ("covers S35 sensors", store.sirui.com/products/sirui-1-33x-s35-series-anamorphic-lens), Laowa 7.5 T2.9 Zero-D ("Format Compatibility S35", venuslens.net)
    (r"MK18-55|MK50-135|Cinema 11-20|PZ 18-110|^Sony 18-110mm|Laowa 7\.5mm T/?2\.9 Zero-D", "S35", None),
    (r"Sigma|SIGMA|NISI|NiSi|Signature|SIGNATURE|Supreme|Vista|VESPID|Dulens|Zero-D|Ranger|PeriProbe|Pro2be|Probe|X-Tract|IRON GLASS|"
     r"SP3|Panchro|Simera|BLACKWING|LEICA R|Cine M|Compact Prime|CP\.[23]|Nano Prime|CANON FD|V35|Batis|Loxia|Samyang|SAMYANG|"
     r"Sony FE|SONY FE|SONY Sony|SONY Zoom|SONY Prime|SONY E-Mount|SONY E 70|Sony 50mm|CANON EF|CANON ZOOM|CANON Tele Prime|Sigma EF|"
     r"ZEISS EF|Milvus|Otus|Lumix S|LUMIX S|DJI 17-28|Full-Frame|Full Frame|\bFF\b|CZ\.2|LWZ|Catta|AT-X 100|Laowa EF|LAOWA EF|"
     r"Venus 8-15|Gnosis|Tilt-Shift|Super Telephoto|BLAZAR|BLAZER|Viltrox|SIRUI 50mm|LAOWA 9mm", "FF", None),
    (r"Ultra Prime|ULTRA PRIME|Master Prime|Master Zoom|Standard Prime|STANDARD SPEED|Standard 180|ZEISS High Speed|High Speed Prime|"
     r"COOKE S4|S4i|Summilux|Summicron|CineAlta|Alura|ALURA|Optimo|Cabrio|CABRIO|Cine Zoom 17-120|25-250|Nanomorph|Atlas Orion|S6i|"
     r"Angenieux 15-40|Angenieux 30-90|Master Macro|Cooke S4 |Pictor", "S35", None),   # Pictor: DZOFilm's Super35 zooms (Utopia's names say Super35)
]
COVERAGE_MORE = [  # after COVERAGE_RULES, for names none of them knows (Different's still and vintage lenses, 26.11)
    (r"\bRF-S\b|Fujifilm XF|Fujinon XF|\bXF ?\d|E PZ 18-105|ATX-I 11-16|Tokina (AF )?11-16mm F/2\.8|Tokina (16-50|50-135)mm f/2\.8|"
     r"Vario-Tessar T\* E 16-70", "APS-C"),   # Tokina AT-X DX, Sony E (APS-C lines; 28.12)
    (r"^Panasonic 12-35mm", "MFT"),
    (r"Mamiya", "MF"),
    (r"\bS35\b|Super ?35|Veydra", "S35"),
    (r"\bCP ?[23]\b|Canon RF\b|Sony Sonnar|Vario-Tessar T\* FE|Tamron .*(E Mount|Sony E)|Laowa 100mm f/2\.8 Macro|Laowa 15mm f/4|Xeen CF|Nikkor|Minolta|Rokkor|"
     r"ZE Classic|Distagon|Planar|Contax|Zeiss Jena|Helios|Mir-|TAIR|Jupiter|Petzval|Belomo|Leica R\b|Sonnar|Angenieux 180mm|DJI 75mm|Leica 15mm|"
     r"^Sony \d+(-\d+)?mm f/[\d.]+ (GM|G)$|^Sony 28-135mm|^Canon \d+(-\d+)?mm f/[\d.]+L|^Zeiss .*\bEF$|^Zeiss ZE|Panasonic Lumix 70-200|"
     r"Angenieux 28-70 f2\.6|Angenieux 2\*35|Ironglass Cinemod", "FF"),   # Sony FE G / GM, Canon EF L, Zeiss ZE, Lumix S, 35mm SLR zooms, Ironglass's Mir and Zenitar (28.12)
]
STOP_SERIES = [  # the stop of a series whose names don't carry it (maker's figure)
    (r"^Cooke SP3 \d+mm", "T2.4"),
    (r"Optimo DP Rouge (16-42|30-80)", "T2.8"),
    (r"^CANON Zoom Lens EF ?24-105", "f/4"),
]
STOP_RE = re.compile(r"\bT\*?\s?/?\s?(\d+(?:\.\d+)?(?:\s?[-–]\s?\d+(?:\.\d+)?)?)(?![\d.]*mm)", re.I)


def lens_meta(house, cat_id, sub_id, n):
    if cat_id != "lenses" or sub_id == "adapters":
        return None
    s = SETS_N.get(house, {}).get(_norm(n))
    m = {}
    if s:
        f = s["f"]
        m["set"] = True
        m["focals"] = ", ".join(f) + ("mm" if not any("-" in x for x in f) else "mm zooms")
        m["count"] = s.get("n", len(f))   # n: lenses of one focal length (a probe's modules)
        if s.get("t"): m["stop"] = s["t"]
        if s.get("c"): m["coverage"] = s["c"]
        if s.get("sq"): m["squeeze"] = s["sq"]
        if s.get("note"): m["note"] = s["note"]
        if s.get("sku"): m["sku"] = s["sku"]
        if s.get("fd"): m["fd"] = s["fd"]
        return m
    if sub_id == "b4":
        m["coverage"] = "2/3"
        z = re.search(r"(\d+)\s*[a-z]*\s*x\s*(\d+(?:\.\d+)?)", n, re.I)
        if z:
            ratio, wide = int(z.group(1)), float(z.group(2))
            m["focals"] = f"{wide:g}–{ratio * wide:.0f}mm"
        return m
    z = re.search(r"(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*mm", n, re.I) or re.search(r"(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\s*/\s*T", n)
    p = re.search(r"(?<![\d.])(\d+(?:\.\d+)?)\s*mm", n, re.I)
    if not z and not p:
        for zz in re.finditer(r"(?<![\d.:fFtT])(?<!f/)(?<!F/)(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)(?![\d.])", n):
            if 4 <= float(zz.group(1)) < float(zz.group(2)): z = zz; break
    if z:
        m["focals"] = f"{z.group(1)}–{z.group(2)}mm"
    elif p:
        m["focals"] = f"{p.group(1)}mm"
    t = STOP_RE.search(n)
    fs = (re.search(r"\bf\s?/\s?(\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?)", n, re.I) or re.search(r"\b1:(\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?)", n)
          or re.search(r"\bf(\d(?:\.\d+)?(?:-\d(?:\.\d+)?)?)\b", n) or re.search(r"(?<![\d.])(\d(?:\.\d)?)/\d+-\d+", n))   # f2.5-3.3; Sony's 2.8/70-200
    if t:
        m["stop"] = "T" + t.group(1).replace(" ", "").replace("-", "–")
    elif fs:
        m["stop"] = "f/" + fs.group(1)
    else:
        for pat, st in STOP_SERIES:
            if re.search(pat, n, re.I): m["stop"] = st; break
    for pat, cov, note in COVERAGE_RULES:
        if re.search(pat, n, re.I):
            m["coverage"] = cov
            if note: m["note"] = note
            break
    else:
        for pat, cov in COVERAGE_MORE:
            if re.search(pat, n, re.I): m["coverage"] = cov; break
    sq = re.search(r"(1\.33|1\.5|1\.6|2)\s*x\b", n, re.I) if re.search(r"anamorph", n, re.I) else None
    if sq: m["squeeze"] = sq.group(1) + "x"
    elif re.search(r"Atlas Orion|S6i Anamorphic|Optimo Anamorphic", n, re.I): m["squeeze"] = "2x"
    return m or None


# Camera accessories by what they're for, not by who makes them: the subcategories that were only split by manufacturer.
# Each rule is (pattern, group), tried in order; the first group listed for a subcategory is also the order they show in.
FUNC_GROUPS = {
    "general": (["Slates & Timecode", "Laptops & Tablets", "GoPro & Action Cams", "Camera Control", "Remotes & Motion Control", "Carts", "On-set Tools"], [
        (r"clapper|\bslate|time-?code|\btc\b|syncbox|denecke", "Slates & Timecode"),
        (r"macbook|ipad|laptop|vostro|tablet", "Laptops & Tablets"),
        (r"gopro|go pro|osmo action|osmo pocket|insta360|insta ace", "GoPro & Action Cams"),
        (r"camera control|travel router", "Camera Control"),  # Ofir 20.12: the Halow kit and its router
        (r"remote control unit|\brcu-|giga t|motion control|\bbolt\b|rotating platform|rotating display|\brm-30bp\b|motori[sz]ed", "Remotes & Motion Control"),
        (r"\bcart\b|magliner|dolly", "Carts"),
    ], "On-set Tools"),
    "rigs_stabilizers": (["Gimbals", "Gimbal Accessories", "Easyrig & Support Vests", "Steadicam", "Shoulder & Handheld", "Bridge Plates & Lens Supports", "Vertical Format", "Other Rigs"], [
        (r"for (dji )?(rs|ronin)\b.*vertical|vertical .*for (dji )?rs\b|ronin 4d (expansion|side)|ronin-s focus wheel|ronin 4d .*plate", "Gimbal Accessories"),  # Ofir 20.12
        (r"vertical", "Vertical Format"),
        (r"bridge plate|\bc?bp-\d|lens support|\bls-1\d", "Bridge Plates & Lens Supports"),
        (r"for (dji )?(rs|ronin)\b|for ronin|gimbal control wheels|\bmimic\b|4d flex", "Gimbal Accessories"),
        (r"easy ?rig|flowcine|serene|stabil\b|mantis|armor man|flota|ready rig|snorricam|puppeteer|gravity one", "Easyrig & Support Vests"),
        (r"steadicam|glidecam", "Steadicam"),
        (r"ronin|\bmovi\b|maxima|\brs ?\d", "Gimbals"),
        (r"shoulder|hand ?grip|handle|eng rig|fig rig|dslr rig|cinesaddle|steady bag|helmet|hermit|\bs-4\b", "Shoulder & Handheld"),
    ], "Other Rigs"),
    "car_mounts": (["Suction Mounts", "Magnet Mounts", "Car Rigs & Hard Mounts"], [
        (r"suction|hydra alien", "Suction Mounts"),
        (r"magnet|androokie", "Magnet Mounts"),
    ], "Car Rigs & Hard Mounts"),
    "tripods": (["Fluid Heads", "Geared Heads", "Tripod Kits", "Tripod Legs", "Baby Legs", "Hi-Hats", "Monopods", "Pedestals"], [
        (r"pedestal|pro ped", "Pedestals"),
        (r"monopod", "Monopods"),
        (r"high hat|hi-?hat", "Hi-Hats"),
        (r"\bbaby\b", "Baby Legs"),
        (r"with .*\blegs\b|tripod with|\bkit\b|compact advanced|secced|sachtler ace|\bsvt\d", "Tripod Kits"),
        (r"\blegs\b|\btripod\b|spreader", "Tripod Legs"),
        (r"arri head|geared|arrihead", "Geared Heads"),
    ], "Fluid Heads"),
    "underwater": (["Cinema Camera Housings", "Mirrorless Housings", "Action Cam Housings"], [
        (r"gopro|go pro|insta360", "Action Cam Housings"),
        (r"alexa|\bz7\b|\bex3\b|scubacam", "Cinema Camera Housings"),
    ], "Mirrorless Housings"),
    "recorders": (["Recorders", "Tape Decks"], [
        (r"betacam|\bhvr-|\bbr-hd|\bj-30", "Tape Decks"),
    ], "Recorders"),
}


def func_group(sub_id, n):
    order, rules, default = FUNC_GROUPS[sub_id]
    for pat, g in rules:
        if re.search(pat, n, re.I):
            return g
    return default
