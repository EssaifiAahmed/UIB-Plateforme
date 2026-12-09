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


# Diplômes d'accès proposés selon le niveau du candidat (classement manuel de la nomenclature).
DIPLOMES_PAR_NIVEAU = {
    "bac+2": [
        "Diplôme d’Etudes Universitaire en Sciences et Techniques", "Brevet de Technicien Supérieur",
        "Diplôme des études universitaires générales", "Diplôme des études générales dans les sciences et techniques",
        "Ancien Diplôme universitaire de technologie", "Diplôme des études universitaires professionnelles",
        "Brevet de technicien spécialisé", "Attestation d'admissibilité au CNC", "Diplôme de technicien spécialisé",
        "Classes Préparatoires aux Grandes Ecoles", "Diplôme des Etudes Préparatoires en Commerce et Gestion",
        "Diplôme universitaire de technologie", "Diplôme des études Préparatoires en sciences de l'ingénieur",
        "2 années Préparatoires en Ingénierie", "Ancien Années Préparatoires", "2 Années Préparatoires au Cycle Ingénieur",
    ],
    "bac+3": [
        "Licence des études fondamentales", "Ancien Licence en sciences et techniques", "Licence professionnelle",
        "Licence en éducation", "Bachelor", "Licence", "Bac + 3 ans", "Bac + 3 ans (S5/S6)",
        "Licence professionnelle (S5/S6)", "3 ans après Bac", "3 ans après Bac(fondamental)",
        "3 ans après Bac (professionnel)", "Licence CNPN 2023",
    ],
    "bac+4": ["Bac + 4 ans", "Bachelor", "INGENIEUR D'APPLICATION OU EQUIVALENT"],
    # Bac+5 et plus : accès au Doctorat.
    "bac+5": [
        "Master", "Master spécialisé", "Master en Sciences et Techniques", "Ancien Master", "Master CNPN 2024",
        'Bac + 5 ans', '2 ans après un diplôme "Bac+3ans"', '2 ans après "Bac+3ans"',
        '2 ans après un diplôme "Bac+3ans" (fondamental)', '2 ans après un diplôme "Bac+3ans" (professionnel)',
        "Diplôme d'ingénieur d'état", "Ancien Diplôme d'ingénieur d'état", "Diplôme Officier Ingénieur d'Etat",
        "5 ans après Baccalauréat en Ingénierie",
        "5ans après bac réparties en cycle prépa intégré (2ans) et cycle de spécialisation (3ans)",
        "5 ans après bac ( 2 années préparatoires et 3 ans cycle de spécialisation)",
        '3 ans après "2 Années Préparatoires"',
        "Diplôme d'études supérieures approfondies", "Diplôme d'études supérieures spécialisées",
        "D.E.S.S (DIPLOM D'ETUDES SUPER. SPECIALISEES)", "D.E.A OU EQUIVALENT",
        "Diplôme des écoles nationales de commerce et de gestion", "Ancien Diplôme des écoles nationales de commerce et gestion",
        "ISCAE-Diplôme du Groupe Institut Supérieur de Commerce et d'Administration des Entreprises",
        "Architecte", "Diplôme de Cycle Supérieur", "Diplôme de Docteur en Médecine", "Diplôme de Docteur en Médecine Dentaire",
        "Diplôme de Docteur en Pharmacie", "Bac + 6 ans", "Bac + 7 ans",
    ],
}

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
    "diplomesParNiveau": {
        niveau: [d for d in noms if d in set(unique(clean(r[0]) for r in rows("diplomes.xlsx")))]
        for niveau, noms in DIPLOMES_PAR_NIVEAU.items()
    },
    "filieresAccreditees": [
        {"etablissement": clean(r[0]), "diplome": clean(r[1]), "code": clean(r[2]), "filiere": clean(r[3]),
         "dureeAnnees": int(r[4]), "anneeAccreditation": int(r[5])}
        for r in rows("filieres_accreditees.xlsx")
    ],
}

with open(OUT, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
print({k: len(v) for k, v in data.items()}, "->", OUT)
