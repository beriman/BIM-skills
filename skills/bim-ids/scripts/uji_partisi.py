"""Uji khusus untuk IFC sintetis dari examples/partitions.json. Tidak menulis ke model."""

import sys
from pathlib import Path

import ifcopenshell
from ifctester import ids


def periksa(model, kasus, target):
    dokumen = ids.open(str(Path(__file__).resolve().parents[1] / "assets" / "partisi.ids"), validate=True)
    dokumen.validate(model, should_filter_version=True)
    aturan, = dokumen.specifications
    jumlah = len(aturan.applicable_entities)
    gagal = len(aturan.failed_entities)
    temuan = sorted(
        (masalah["element"].Name, atribut.name)
        for atribut in aturan.requirements
        for masalah in atribut.failures
    )
    print(f"{kasus} | {jumlah} diperiksa | {jumlah - gagal} lulus | {gagal} gagal | {temuan}")
    if jumlah != 3 or aturan.status != (not target) or temuan != target:
        raise SystemExit("Hasil berbeda dari contoh PARTISI-01.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Jalankan python uji_partisi.py uji-ids/model-3d.ifc")
    model = ifcopenshell.open(sys.argv[1])
    walls = model.by_type("IfcWall")
    if model.schema_identifier != "IFC4" or sorted(w.Name or "" for w in walls) != ["P1", "P2", "P3"]:
        raise SystemExit("Gunakan model IFC4 sintetis dari examples/partitions.json.")
    periksa(model, "SIM-IDS-01", [])
    # Perubahan hanya di memori. Kedua kegagalan berasal dari satu dinding.
    p2 = next(w for w in walls if w.Name == "P2")
    p2.Tag = None
    p2.ObjectType = "P-125"
    periksa(model, "SIM-IDS-02", [("P2", "ObjectType"), ("P2", "Tag")])
