"""Periksa IFC STEP dan IDS lokal. Tulis satu laporan JSON ke stdout."""

import hashlib
import json
import sys
from contextlib import redirect_stdout
from importlib.metadata import version
from io import BytesIO
from pathlib import Path


def finding(obj, requirement, reason):
    return {"stepId": obj.id(), "globalId": getattr(obj, "GlobalId", None),
            "entity": obj.is_a(), "name": getattr(obj, "Name", None),
            "requirement": requirement, "reason": reason}


def summarize(spec, identifier):
    from ifctester.ids import Attribute

    usage = spec.get_usage()
    result = {"id": identifier, "name": spec.name, "ifcVersion": spec.ifcVersion, "usage": usage,
              "status": "unresolved", "reason": None, "applicable": None, "passed": None,
              "failed": None, "failures": []}
    if not spec.is_ifc_version:
        return dict(result, reason="Skema IFC tidak termasuk dalam ifcVersion.")
    if not spec.applicability or (spec.minOccurs, spec.maxOccurs) not in {
        (1, "unbounded"), (0, "unbounded"), (0, 0)
    }:
        return dict(result, reason="Periksa cakupan atau kardinalitas applicability IDS 1.0.")

    objects = spec.applicable_entities
    issues = result["failures"]
    if usage == "prohibited":
        for obj in objects:
            issues.append(finding(obj, "0..0", "Objek memenuhi kondisi yang dilarang."))
    for facet in spec.requirements:
        for failure in facet.failures:
            obj = failure["element"]
            # IfcTester 0.9.0 flags an unset ($) optional attribute as an empty value.
            if (isinstance(facet, Attribute) and facet.cardinality == "optional"
                    and isinstance(facet.name, str) and getattr(obj, facet.name, None) is None):
                continue
            issues.append(finding(obj, facet.to_string("requirement", spec, facet), failure["reason"]))
    issues.sort(key=lambda issue: (issue["stepId"], issue["requirement"]))
    failed = len({issue["stepId"] for issue in issues})
    result.update(applicable=len(objects), passed=len(objects) - failed, failed=failed,
                  status="failed" if failed else "passed")
    if not objects and usage == "required":
        result.update(status="failed", reason="Tidak ada objek untuk kelompok wajib.")
    if not objects and usage == "optional":
        result.update(status="not_applicable", reason="Kelompok opsional tidak memiliki objek.")
    return result


def check(ifc_file, ids_file):
    import ifcopenshell
    from ifctester import ids
    from xmlschema import XMLSchema

    data, rules = ifc_file.read_bytes(), ids_file.read_bytes()
    # IfcOpenShell can still read entities from a truncated STEP file.
    if b"END-ISO-10303-21;" not in data:
        raise ValueError("Penanda akhir IFC STEP tidak ditemukan.")
    model = ifcopenshell.file.from_string(data.decode("utf-8-sig"))
    # Validate against the packaged schema only. Preserve identifiers omitted by Ids.parse.
    schema = XMLSchema(Path(ids.__file__).with_name("ids.xsd"), allow="local", defuse="always")
    raw = schema.decode(BytesIO(rules), strip_namespaces=True, use_location_hints=False)
    document = ids.Ids().parse(raw)
    document.validate(model, should_filter_version=True)
    specs = [summarize(spec, source.get("@identifier"))
             for spec, source in zip(document.specifications, raw["specifications"]["specification"], strict=True)]
    statuses = {s["status"] for s in specs}
    status = next((s for s in ("failed", "unresolved") if s in statuses), "passed")
    return {"status": status, "schema": model.schema_identifier,
            "sha256": {"ifc": hashlib.sha256(data).hexdigest(), "ids": hashlib.sha256(rules).hexdigest()},
            "tools": {name: version(name) for name in ("ifcopenshell", "ifctester")},
            "specifications": specs}


if __name__ == "__main__":
    sys.dont_write_bytecode = True
    try:
        if len(sys.argv) != 3:
            raise ValueError("Jalankan python periksa_ids.py model.ifc persyaratan.ids")
        with redirect_stdout(sys.stderr):
            report = check(Path(sys.argv[1]), Path(sys.argv[2]))
    except Exception as exc:
        reason = getattr(exc, "reason", None) or str(exc)
        report = {"status": "error", "error": type(exc).__name__, "reason": str(reason)[:600]}
    print(json.dumps(report))
    sys.exit({"passed": 0, "failed": 1, "unresolved": 1, "error": 2}[report["status"]])
