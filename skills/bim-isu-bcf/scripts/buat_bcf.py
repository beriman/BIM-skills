"""Buat satu topik tinjauan BCF 2.1 untuk keluaran lokal examples/partitions.json."""

import argparse
import hashlib
import json
import re
from pathlib import Path
from tempfile import TemporaryDirectory

import ifcopenshell.geom
from bcf.v2.bcfxml import BcfXml
from bcf.v2.model import Header, HeaderFile
from ifcopenshell.util.shape import get_bbox_centroid


def buat_bcf(folder, tujuan):
    sumber = folder / "model-3d.ifc"
    if tujuan.suffix.lower() != ".bcfzip" or tujuan.resolve().is_relative_to(folder.resolve()):
        raise ValueError("Pilih berkas .bcfzip baru di luar folder ekspor.")
    info = json.loads((folder / "geometri.json").read_text(encoding="utf-8"))["informationManagement"]
    data = sumber.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    if info.get("mode") != "local" or info["sha256"][sumber.name] != digest:
        raise ValueError("Gunakan model lokal yang cocok dengan SHA-256 di geometri.json.")

    model = ifcopenshell.file.from_string(data.decode("ascii"))
    proyek, = model.by_type("IfcProject")
    dinding = model.by_type("IfcWall")
    if model.schema_identifier != "IFC4" or sorted(w.Tag or "" for w in dinding) != ["P1", "P2", "P3"]:
        raise ValueError("Gunakan tiga partisi IFC4 dari examples/partitions.json.")
    p2 = next(w for w in dinding if w.Tag == "P2")
    if not all(re.fullmatch(r"[0-3][A-Za-z0-9_$]{21}", obj.GlobalId or "") for obj in (proyek, p2)):
        raise ValueError("Periksa GlobalId proyek dan P2.")
    if sum(obj.GlobalId == p2.GlobalId for obj in model.by_type("IfcRoot")) != 1:
        raise ValueError("GlobalId P2 harus unik.")

    # IfcOpenShell menghasilkan koordinat dunia dalam meter untuk kamera BCF.
    opsi = ifcopenshell.geom.settings()
    opsi.set("use-world-coords", True)
    bentuk = ifcopenshell.geom.create_shape(opsi, p2)
    pusat = get_bbox_centroid(bentuk.geometry)

    paket = BcfXml.create_new(project_name="Contoh partisi lokal")
    topik = paket.add_topic(
        "Tinjau identitas dan tipe partisi P2",
        f"Periksa Tag P2 dan ObjectType P-120 terhadap PARTISI-01. SHA-256 IFC {digest}",
        "contoh@example.invalid", topic_type="Request", topic_status="Open",
    )
    topik.header = Header(file=[HeaderFile(
        filename=sumber.name, ifc_project=proyek.GlobalId, is_external=True,
    )])
    topik.add_viewpoint_from_point_and_guids(pusat, p2.GlobalId)

    # BcfXml.save dapat menimpa berkas. Bentuk arsip dahulu di direktori sementara.
    with TemporaryDirectory() as sementara:
        arsip = Path(sementara) / tujuan.name
        paket.save(arsip)
        with tujuan.open("xb") as keluaran:
            keluaran.write(arsip.read_bytes())
    print(f"{tujuan} | Topik {topik.guid} | P2 {p2.GlobalId} | SHA-256 {digest}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path, help="Folder hasil drawing-2d-3d.mjs")
    parser.add_argument("--out", type=Path, required=True, help="Arsip .bcfzip di luar folder ekspor")
    args = parser.parse_args()
    try:
        buat_bcf(args.folder, args.out)
    except FileExistsError:
        parser.error("Berkas tujuan sudah ada. Pilih nama baru.")
    except (OSError, KeyError, RuntimeError, ValueError, TypeError, AttributeError) as error:
        parser.error(str(error))
