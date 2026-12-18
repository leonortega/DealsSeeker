#!/usr/bin/env python3
"""Build the DealsSeeker es/en tag lexicons from Open Multilingual WordNet data.

Downloads (or reads a local cache of) the OMW English (Princeton WordNet) and
Spanish (Multilingual Central Repository) tab files, expands a curated list of
marketplace seed concepts through shared synsets (synonyms in-language,
translations cross-language), and regenerates the checked-in lexicon data:

  - src/DealsSeeker.Shared/Tags/WordnetLexiconData.cs
  - src/DealsSeeker.ReactNative/src/utils/tagLexiconData.ts

The relation set is curated: only noun and adjective synsets are read, an
unpinned seed expands over its first two senses, and only synonym relations
(the lemmas sharing a synset) are emitted. The OMW tab files carry no synset
pointers, so direct hypernyms are not available from this source; the runtime
stems terms with the Spanish and English Snowball stemmers, so no plural
expansion is stored here. Hand corrections live in the overlay
(src/DealsSeeker.Shared/Tags/lexicon.overlay.json), never in the output.

Licenses: Spanish MCR data is CC BY 3.0 (see generated file headers); English
WordNet carries the Princeton WordNet license. Do not edit the generated files.

Usage:
    python scripts/build-lexicon.py [--cache-dir DIR]
"""

import argparse
import json
import re
import sys
import unicodedata
import urllib.request
from pathlib import Path

EN_URL = "https://raw.githubusercontent.com/omwn/omw-data/master/wns/eng/wn-data-eng.tab"
SPA_URL = "https://raw.githubusercontent.com/omwn/omw-data/master/wns/mcr/wn-data-spa.tab"

MAX_RELATED_PER_TERM = 24
MAX_SYNSET_LEMMAS = 10
MAX_LEMMA_WORDS = 3
# Nouns and adjectives only: verbs and adverbs rarely describe a marketplace
# item, and their synsets add noise to tag suggestions.
KEPT_POS = {"n", "a", "s"}
# A seed expands over its first senses only; later senses drift in meaning.
MAX_SEED_SENSES = 2

# Marketplace seed concepts. Each concept: English seeds, Spanish seeds, and
# curated extra terms (broader categories, modern vocabulary WordNet lacks).
# A seed is a lemma or (lemma, synset_id) pinning one sense — required for
# ambiguous lemmas (banco = bench, not bank; sillón = sofa/armchair senses).
# Unpinned seeds expand over their noun synsets only.
CONCEPTS = [
    # id, en_seeds, es_seeds, en_extra, es_extra
    ("coffee", [("coffee", "07929519-n")], [("café", "07929519-n")], ["espresso", "latte"], ["espresso", "latte"]),
    ("tea", [("tea", "07933274-n")], [("té", "07933274-n")], ["chai", "infusion"], ["chai", "infusion"]),
    ("bakery", [("bakery", None)], [("panadería", "02776631-n")], ["bread", "pastry"], ["pan"]),
    ("discount", [], [], ["discount", "deal", "promo", "sale", "offer"], ["descuento", "oferta", "rebaja", "promocion"]),
    ("fresh", [], [], ["fresh", "organic", "new"], ["fresco", "organico", "nuevo"]),
    ("sofa", [("sofa", "04256520-n"), ("couch", "04256520-n"), ("armchair", "02738535-n")],
     [("sofá", "04256520-n"), ("sillón", "04256520-n"), ("sillón", "02738535-n")],
     ["furniture", "furnishings", "sofa bed"], ["muebles", "mobiliario", "sofa cama"]),
    ("chair", [("chair", "03001627-n"), ("stool", "04326896-n"), ("bench", "02828884-n")],
     [("silla", "03001627-n"), ("taburete", "04326896-n"), ("banco", "02828884-n")], ["seat", "seating"], ["asiento"]),
    ("table", [("table", "04379243-n"), ("desk", None)], [("mesa", "04379243-n"), ("escritorio", "03179701-n")], [], []),
    ("bed", [("bed", "02818832-n"), ("mattress", None)], [("cama", "02818832-n"), ("colchón", None)], ["bedroom"], ["dormitorio"]),
    ("lamp", [("lamp", "03636248-n"), ("light bulb", None)], [("lámpara", "03636248-n"), ("bombilla", None)], ["lighting"], ["iluminacion"]),
    ("phone", [("cellphone", "02992529-n"), ("telephone", "04401088-n")],
     [("celular", "02992529-n"), ("móvil", "02992529-n"), ("teléfono", "04401088-n")],
     ["smartphone", "mobile", "phone"], ["smartphone", "telefono"]),
    ("computer", [("computer", "03082979-n"), ("laptop", None)],
     [("computadora", "03082979-n"), ("ordenador", "03082979-n"), ("portátil", "03642806-n")],
     ["technology", "electronics"], ["tecnologia", "electronica"]),
    ("audio", [("headphone", None), ("earphone", "03261776-n"), ("speaker", "03691459-n")],
     [("auricular", "03261776-n"), ("audífono", "03261776-n"), ("altavoz", "03691459-n")], ["audio", "bluetooth"], ["audio", "bluetooth"]),
    ("shoes", [("shoe", "04199027-n"), ("boot", "02872752-n"), ("running shoe", None)],
     [("zapato", None), ("bota", "02872752-n")], ["sneakers", "footwear"], ["calzado", "zapatillas", "deportivas", "tenis"]),
    ("clothing", [("jacket", "03589791-n"), ("dress", "03236735-n"), ("shirt", None)],
     [("chaqueta", "03589791-n"), ("vestido", "03236735-n"), ("camisa", "04197391-n"), ("vaqueros", None), ("pantalón", "04489008-n")],
     ["clothing", "clothes", "jeans", "trousers"], ["ropa"]),
    ("car", [("car", "02958343-n"), ("automobile", "02958343-n")],
     [("coche", "02958343-n"), ("auto", "02958343-n"), ("carro", "02958343-n")], ["vehicle"], ["vehiculo"]),
    ("bicycle", [("bicycle", "02834778-n"), ("bike", "02834778-n")], [("bicicleta", "02834778-n")], ["cycling"], ["ciclismo"]),
    ("motorcycle", [("motorcycle", None), ("motorbike", None)], [("motocicleta", "03790512-n"), ("moto", "03790512-n")], [], []),
    ("kitchen", [("kitchen", None), ("oven", None), ("refrigerator", None), ("microwave", "03761084-n")],
     [("cocina", "03619890-n"), ("horno", "03862676-n"), ("refrigerador", "04070727-n"), ("microondas", "03761084-n")],
     ["fridge", "appliance"], ["nevera", "electrodomestico"]),
    ("garden", [("garden", "03417345-n"), ("plant", "00017222-n"), ("flower", "11669335-n")],
     [("jardín", "03417345-n"), ("planta", "00017222-n"), ("flor", "11669335-n")], ["outdoor"], ["exterior"]),
    ("home", [("bedroom", "02821627-n"), ("bathroom", "02807731-n"), ("house", "03544360-n")],
     [("dormitorio", "02821627-n"), ("baño", "02807731-n"), ("casa", "03544360-n")], ["home", "living room"], ["hogar", "sala"]),
    ("book", [("book", "02870092-n"), ("novel", "03833065-n")], [("libro", "02870092-n"), ("novela", "03833065-n")], [], []),
    ("toy", [("toy", "03964744-n"), ("game", "00430606-n")], [("juguete", "03964744-n"), ("juego", "00430606-n")], [], []),
    ("sport", [("soccer", "00478262-n"), ("ball", "02778669-n")],
     [("fútbol", "00478262-n"), ("pelota", "02778669-n")], ["sport"], ["deporte"]),
    ("beauty", [("makeup", "03714235-n"), ("perfume", None), ("lipstick", None)],
     [("maquillaje", "03714235-n"), ("perfume", None)], ["beauty"], ["belleza"]),
    ("jewelry", [("necklace", None), ("ring", "04092609-n"), ("jewelry", None)],
     [("collar", "03814906-n"), ("anillo", "04092609-n"), ("joyas", None)], ["jewellery", "watch"], ["joyeria", "reloj"]),
    ("tools", [("tool", "04451818-n"), ("drill", "03239726-n"), ("hammer", "03481172-n"), ("screwdriver", None)],
     [("herramienta", "04451818-n"), ("taladro", "03239726-n"), ("martillo", "03481172-n"), ("destornillador", None)], [], []),
    ("pet", [("dog", "02084071-n"), ("cat", "02121620-n"), ("pet", "01318894-n")],
     [("perro", "02084071-n"), ("gato", "02121620-n"), ("mascota", "01318894-n")], [], []),
    ("baby", [("baby", "09827683-n"), ("stroller", "02766534-n")], [("bebé", "09827683-n"), ("cochecito", None)], ["kids"], ["ninos"]),
    ("office", [("office", "03841666-n"), ("printer", "04004475-n"), ("monitor", "03782190-n")],
     [("oficina", "03841666-n"), ("impresora", None), ("monitor", "03085219-n")], [], []),
    ("tv", [("television", "04405907-n"), ("camera", "02942699-n")], [("televisión", "04405907-n"), ("cámara", "02942699-n")], ["tv"], ["tv", "televisor"]),
    ("housing", [("apartment", None)], [("apartamento", None), ("departamento", "02726305-n")],
     ["rent", "rental", "property", "house"], ["alquiler", "propiedad", "vivienda", "casa"]),
    ("food", [("food", "00021265-n"), ("fruit", "13134947-n"), ("vegetable", "07707451-n")],
     [("comida", "00021265-n"), ("fruta", None), ("verdura", "07707451-n")], ["groceries"], ["alimentos"]),
    ("electronics", [("battery", "02810471-n"), ("charger", None)], [("batería", "02810471-n"), ("cargador", None)], ["electronics", "gadget"], ["electronica", "aparato"]),
]


def normalize(value: str) -> str:
    """Mirror TagLexicon.NormalizeTag: trim punctuation, lowercase, strip diacritics."""
    value = value.strip().strip(".,;:!?\"'()[]{}").lower().replace("_", " ")
    decomposed = unicodedata.normalize("NFD", value)
    without_marks = "".join(c for c in decomposed if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", without_marks).strip()


def decode_tab(path: Path) -> str:
    raw = path.read_bytes()
    try:
        return raw.decode("utf-8")
    except UnicodeDecodeError:
        return raw.decode("latin-1")


def load_wordnet(path: Path):
    """Return (synset -> [normalized lemmas], normalized lemma -> [synset ids])."""
    synsets: dict[str, list[str]] = {}
    lemma_index: dict[str, list[str]] = {}
    for line in decode_tab(path).splitlines():
        parts = line.split("\t")
        if len(parts) != 3 or parts[0].startswith("#"):
            continue
        synset_id, _column, lemma = parts
        if synset_id.rsplit("-", 1)[-1] not in KEPT_POS:
            continue
        normalized = normalize(lemma)
        if not normalized or len(normalized.split()) > MAX_LEMMA_WORDS:
            continue
        synsets.setdefault(synset_id, []).append(normalized)
        lemma_index.setdefault(normalized, []).append(synset_id)
    return synsets, lemma_index


def download(url: str, dest: Path) -> Path:
    if not dest.exists():
        dest.parent.mkdir(parents=True, exist_ok=True)
        print(f"Downloading {url} -> {dest}", file=sys.stderr)
        urllib.request.urlretrieve(url, dest)
    return dest


def seed_synsets(lemma, pin, wordnet, concept_id, lang, warnings):
    normalized = normalize(lemma)
    if pin:
        if normalized not in wordnet[0].get(pin, []):
            raise SystemExit(
                f"Pinned seed mismatch: {concept_id}/{lang} '{lemma}' is not in {pin} "
                f"(has {wordnet[0].get(pin)}). Update the pin in build-lexicon.py."
            )
        return [pin]
    noun_synsets = [s for s in wordnet[1].get(normalized, []) if s.endswith("-n")]
    if not noun_synsets:
        warnings.append(f"{concept_id}/{lang}: seed '{lemma}' has no noun synset")
    elif len(noun_synsets) > MAX_SEED_SENSES:
        warnings.append(
            f"{concept_id}/{lang}: seed '{lemma}' unpinned with {len(noun_synsets)} noun synsets; "
            f"keeping the first {MAX_SEED_SENSES}"
        )
    return noun_synsets[:MAX_SEED_SENSES]


def build_lexicons(en, spa):
    by_language = {"en": en, "es": spa}
    lexicons: dict[str, dict[str, list[str]]] = {"en": {}, "es": {}}
    warnings = []

    for concept_id, en_seeds, es_seeds, en_extra, es_extra in CONCEPTS:
        seeds_by_lang = {"en": en_seeds, "es": es_seeds}
        extras_by_lang = {"en": en_extra, "es": es_extra}

        # Universe per language: synset lemmas (both languages) + curated extras.
        universes: dict[str, set[str]] = {"en": set(), "es": set()}
        for lang in ("en", "es"):
            for lemma, pin in seeds_by_lang[lang]:
                for synset_id in seed_synsets(lemma, pin, by_language[lang], concept_id, lang, warnings):
                    for source_lang in ("en", "es"):
                        lemmas = by_language[source_lang][0].get(synset_id, [])
                        if len(lemmas) <= MAX_SYNSET_LEMMAS:
                            universes[source_lang].update(lemmas)
            universes[lang].update(normalize(extra) for extra in extras_by_lang[lang])

        ordered_extras = [normalize(e) for e in extras_by_lang["en"]] + [normalize(e) for e in extras_by_lang["es"]]

        # Entries only for seed/extra terms; values are the concept universe
        # (curated extras first, then alphabetical), excluding the term itself.
        for lang in ("en", "es"):
            keys = {normalize(lemma) for lemma, _pin in seeds_by_lang[lang]}
            keys.update(normalize(extra) for extra in extras_by_lang[lang])
            keys.discard("")
            for key in keys:
                related = [e for e in ordered_extras if e != key]
                related += [t for t in sorted(universes["en"] | universes["es"]) if t != key and t not in related]
                related = related[:MAX_RELATED_PER_TERM]
                if related:
                    existing = lexicons[lang].setdefault(key, [])
                    for term in related:
                        if term not in existing:
                            existing.append(term)
                    lexicons[lang][key] = existing[:MAX_RELATED_PER_TERM]

    lexicons = {lang: dict(sorted(entries.items())) for lang, entries in lexicons.items()}
    return lexicons, warnings


CS_HEADER = """// <auto-generated/>
// Generated by scripts/build-lexicon.py from Open Multilingual WordNet data:
// English: Princeton WordNet (OMW eng tab file; Princeton WordNet license).
// Spanish: Multilingual Central Repository 3.0 via OMW (CC BY 3.0):
//   Gonzalez-Agirre, Laparra & Rigau (2012), Multilingual Central Repository
//   version 3.0, GWC 2012. https://creativecommons.org/licenses/by/3.0/
// Do not edit by hand; edit the seed concepts in scripts/build-lexicon.py and rerun it.

"""

TS_HEADER = """// Generated by scripts/build-lexicon.py from Open Multilingual WordNet data:
// English: Princeton WordNet (OMW eng tab file; Princeton WordNet license).
// Spanish: Multilingual Central Repository 3.0 via OMW (CC BY 3.0):
//   Gonzalez-Agirre, Laparra & Rigau (2012), Multilingual Central Repository
//   version 3.0, GWC 2012. https://creativecommons.org/licenses/by/3.0/
// Do not edit by hand; edit the seed concepts in scripts/build-lexicon.py and rerun it.

"""


def write_cs(lexicons, path: Path):
    lines = [CS_HEADER, "namespace DealsSeeker.Shared.Tags;\n\ninternal static class WordnetLexiconData\n{\n"]
    lines.append("    public static readonly IReadOnlyDictionary<string, IReadOnlyDictionary<string, IReadOnlyList<string>>> RelatedTermsByLanguage =\n")
    lines.append("        new Dictionary<string, IReadOnlyDictionary<string, IReadOnlyList<string>>>(StringComparer.OrdinalIgnoreCase)\n        {\n")
    for lang in ("en", "es"):
        lines.append(f'            ["{lang}"] = new Dictionary<string, IReadOnlyList<string>>(StringComparer.OrdinalIgnoreCase)\n            {{\n')
        for term, related in lexicons[lang].items():
            values = ", ".join(json.dumps(term_value, ensure_ascii=False) for term_value in related)
            lines.append(f"                [{json.dumps(term, ensure_ascii=False)}] = new[] {{ {values} }},\n")
        lines.append("            },\n")
    lines.append("        };\n}\n")
    path.write_text("".join(lines), encoding="utf-8")


def write_ts(lexicons, path: Path):
    payload = {lang: lexicons[lang] for lang in ("en", "es")}
    body = json.dumps(payload, ensure_ascii=False, indent=2, sort_keys=True)
    path.write_text(
        TS_HEADER + f"export const relatedTermsByLanguage: Record<string, Record<string, string[]>> = {body};\n",
        encoding="utf-8",
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache-dir", default=None, help="Where to cache downloaded .tab files")
    parser.add_argument("--eng", default=None, help="Path to wn-data-eng.tab (skip download)")
    parser.add_argument("--spa", default=None, help="Path to wn-data-spa.tab (skip download)")
    args = parser.parse_args()

    import tempfile

    cache_dir = Path(args.cache_dir or tempfile.gettempdir()) / "dealseeker-wordnets"
    eng_path = Path(args.eng) if args.eng else download(EN_URL, cache_dir / "wn-data-eng.tab")
    spa_path = Path(args.spa) if args.spa else download(SPA_URL, cache_dir / "wn-data-spa.tab")

    en = load_wordnet(eng_path)
    spa = load_wordnet(spa_path)
    lexicons, warnings = build_lexicons(en, spa)
    for warning in warnings:
        print(f"WARNING: {warning}", file=sys.stderr)

    repo_root = Path(__file__).resolve().parent.parent
    write_cs(lexicons, repo_root / "src/DealsSeeker.Shared/Tags/WordnetLexiconData.cs")
    write_ts(lexicons, repo_root / "src/DealsSeeker.ReactNative/src/utils/tagLexiconData.ts")
    for lang in ("en", "es"):
        print(f"{lang}: {len(lexicons[lang])} entries")


if __name__ == "__main__":
    main()
