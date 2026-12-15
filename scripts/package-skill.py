"""Build a portable skill from the bundled guides and examples. Standard library only."""

import argparse
import csv
import io
import json
import posixpath
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
ENTRY = "skills/bim-lengkap"
LINK = re.compile(r"\]\(([^\s)]+)\)")

# Intentionally enumerate inputs. Never walk arbitrary output or project directories.
FILES = """
LICENSE README.md skills/README.md references/iso-19650-workflow.md
workflows/README.md workflows/bim-delivery.v1.json workflows/bim-lifecycle.md
workflows/bim-lifecycle.v1.json workflows/gambar-2d-3d.md
workflows/kontraktor-paket-awal.md workflows/kontraktor-paket-awal.v1.json
examples/bim-delivery.synthetic.mjs examples/contractor-package.mjs
examples/drawing-2d-3d.mjs examples/drawing-to-3d.mjs examples/partitions.json
examples/preview/denah-2d.svg examples/preview/model-3d.svg examples/preview/tinjauan-4d.png
examples/vector-pdf-fixture.mjs examples/vector-pdf-pilot.mjs
skills/bim-ids/assets/partisi.ids skills/bim-ids/scripts/uji_partisi.py skills/bim-ids/scripts/periksa_ids.py
skills/bim-isu-bcf/scripts/buat_bcf.py
skills/raka-revit-gambar-kerja/references/revit-operations.md
skills/raka-revit-gambar-kerja/references/software-docs.md
src/bim-registers.mjs src/contractor-intake.mjs src/contractor-stages.mjs
src/contractor-workflow.mjs src/delivery-workflow.mjs src/drawing-to-3d.mjs
src/furniture-placement.mjs src/harness.mjs src/information-use.mjs
src/pdf-dimension-evidence.mjs src/project-understanding.mjs src/verify-wall-files.mjs
src/wall-dxf.mjs src/wall-files.mjs src/wall-geometry.mjs src/wall-ifc.mjs
src/wall-obj.mjs src/wall-svg.mjs scripts/bim.mjs templates/Register-BIM.xlsx
workflows/proyek-bim.md examples/proyek-bim.json examples/proyek-aset.json examples/hasil-impor-fm.csv
templates/Proyek-BIM.xlsx scripts/read-project-xlsx.py src/project/output.mjs
templates/COBie-V3.xlsx workflows/cobie.md scripts/write-cobie-xlsx.mjs examples/preview/tinjauan-cobie.png
src/cobie/cli.mjs src/cobie/input.mjs src/cobie/legacy.mjs src/cobie/project.mjs
src/cobie/receipt.mjs src/cobie/relations.mjs src/cobie/review.mjs src/cobie/schema.mjs src/cobie/validate.mjs
src/cobie/view.mjs src/cobie/workbook.mjs
src/project/assets.mjs src/project/common.mjs src/project/cost.mjs
src/project/csv.mjs src/project/dashboard.mjs src/project/dependencies.mjs
src/project/evaluate.mjs src/project/model.mjs src/project/performance.mjs
src/project/plan.mjs src/project/report.mjs src/project/scene.mjs
src/project/schedule.mjs src/project/view.css src/project/view.mjs src/project/workbook.mjs
""".split()


def local_file(name):
    source = ROOT / name
    if source.resolve() != source or not source.is_file():
        raise ValueError(f"Periksa berkas sumber {name}.")
    return source.read_bytes()


def rebase(match):
    target = match.group(1)
    if target.startswith(("https://", "http://", "#")):
        return match.group()
    return "](" + posixpath.normpath(posixpath.join(ENTRY, target)) + ")"


def assemble():
    package = {name: local_file(name) for name in FILES}
    manifest = json.loads(package["workflows/bim-lifecycle.v1.json"])
    for group in manifest["groups"]:
        for skill in group["skills"]:
            name = skill["id"]
            if not re.fullmatch("[a-z0-9]+(?:-[a-z0-9]+)*", name):
                raise ValueError("ID skill tidak valid.")
            folder = "skills/" + name
            guide = local_file(folder + "/SKILL.md")
            package[folder + "/panduan.md"] = guide
            sample = folder + "/assets/register.csv"
            data = local_file(sample)
            header, good, bad = csv.reader(io.StringIO(data.decode("utf-8-sig")))
            if not all(row[0].startswith("SIM-") and len(row) == len(header) for row in (good, bad)):
                raise ValueError(f"Gunakan hanya register contoh bawaan di {folder}.")
            package[sample] = data
            package[f"templates/register-kosong/{name}.csv"] = (",".join(header) + "\r\n").encode()

    # A single discovery entry avoids competing instructions in the installed skill.
    for name, data in package.items():
        if name.endswith(".md"):
            package[name] = LINK.sub(
                lambda link: link.group().replace("/SKILL.md", "/panduan.md"), data.decode()
            ).encode()
        elif name.endswith(".json"):
            package[name] = data.replace(b"/SKILL.md", b"/panduan.md")
    entry = package[ENTRY + "/panduan.md"].decode()
    package["SKILL.md"] = LINK.sub(rebase, entry).encode()

    for name, data in package.items():
        if name.endswith(".md"):
            for link in LINK.findall(data.decode()):
                if link.startswith(("https://", "http://", "#")):
                    continue
                target = posixpath.normpath(posixpath.join(posixpath.dirname(name), link.split("#")[0]))
                if target not in package:
                    raise ValueError(f"Tautan terputus di {name} menuju {link}.")
    return package


def main():
    parser = argparse.ArgumentParser(description="Kemas satu skill BIM lengkap dari repositori sumber.")
    parser.add_argument("--out", type=Path, required=True, help="Berkas .zip baru")
    args = parser.parse_args()
    if args.out.suffix.lower() != ".zip":
        parser.error("Gunakan nama berkas .zip.")
    try:
        package = assemble()
        with ZipFile(args.out, "x") as archive:
            for name, data in sorted(package.items()):
                info = ZipInfo("bim-lengkap/" + name)
                info.external_attr = 0o100644 << 16
                archive.writestr(info, data, compress_type=ZIP_DEFLATED)
    except (ValueError, OSError, csv.Error) as error:
        parser.error(str(error))
    print(f"{args.out} · {len(package)} berkas · bim-lengkap/SKILL.md")


if __name__ == "__main__":
    main()
