"""Convertit les nomenclatures officielles du Ministère (docs/referentiels/*.xlsx)
en JSON consommé par l'API (apps/api/src/modules/ministere/data/referentiels.json).

Usage : python scripts/build-referentiels.py   (requiert : pip install openpyxl xlrd)
"""
import json, os, openpyxl, xlrd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "docs", "referentiels")
OUT = os.path.join(ROOT, "apps", "api", "src", "modules", "ministere", "data", "referentiels.json")


def rows(name):
    ws = openpyxl.load_workbook(os.path.join(SRC, name), read_only=True, data_only=True).worksheets[0]
    return [r for r in list(ws.iter_rows(values_only=True))[1:] if any(c is not None and str(c).strip() for c in r)]


def clean(v):
    return " ".join(str(v).replace("\xa0", " ").split()) if v is not None else ""


def unique(values):
    return list(dict.fromkeys(v for v in values if v))


def entetes_xls(name):
    return xlrd.open_workbook(os.path.join(SRC, name)).sheet_by_index(0).row_values(0)


def entetes_xlsx(name):
    ws = openpyxl.load_workbook(os.path.join(SRC, name), read_only=True).worksheets[0]
    return [c for c in next(ws.iter_rows(values_only=True))]


data = {
    # En-têtes exacts des gabarits officiels (reproduits à l'identique à l'export)
    "gabarits": {
        "etudiants": entetes_xls("liste_des_etudiants.xls"),
        "diplomes": entetes_xlsx("liste_des_diplomes.xlsx"),
    },
    "pays": unique(clean(r[0]) for r in rows("pays.xlsx")),
    "provinces": unique(clean(r[0]) for r in rows("provinces.xlsx")),
    "diplomes": unique(clean(r[0]) for r in rows("diplomes.xlsx")),
    "seriesBac": [
        {"code": clean(r[0]), "libelle": clean(r[1]), "libelleAr": clean(r[2]), "type": clean(r[3])}
        for r in rows("series_bac.xlsx")
    ],
    "filieresAccreditees": [
        {"etablissement": clean(r[0]), "diplome": clean(r[1]), "code": clean(r[2]), "filiere": clean(r[3]),
         "dureeAnnees": int(r[4]), "anneeAccreditation": int(r[5])}
        for r in rows("filieres_accreditees.xlsx")
    ],
}

with open(OUT, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
print({k: len(v) for k, v in data.items()}, "->", OUT)
