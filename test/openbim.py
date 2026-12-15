"""Optional integration tests. Use the Python 3.12 environment specified in README.md."""

import hashlib
import json
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

import ifcopenshell
from bcf.v2.bcfxml import BcfXml

ROOT = Path(__file__).resolve().parents[1]
IDS = ROOT / "skills/bim-ids"
BCF = ROOT / "skills/bim-isu-bcf/scripts/buat_bcf.py"
RULES = (IDS / "assets/partisi.ids").read_text(encoding="utf-8")


def invoke(script, *args, code=0):
    result = subprocess.run([sys.executable, script, *args], capture_output=True, text=True, timeout=45)
    if result.returncode != code:
        raise AssertionError((result.stdout, result.stderr))
    return result.stdout


class ExchangeTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temp = TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        cls.folder = Path(temp.name)
        cls.export = cls.folder / "model"
        subprocess.run(["node", ROOT / "examples/drawing-2d-3d.mjs", "--out", cls.export],
                       check=True, capture_output=True, timeout=30)
        cls.path = cls.export / "model-3d.ifc"
        cls.original = cls.path.read_bytes()
        model = ifcopenshell.open(cls.path)
        p2 = next(w for w in model.by_type("IfcWall") if w.Tag == "P2")
        cls.guid = p2.GlobalId
        p2.Tag = None
        cls.no_tag = model.to_string().encode()
        p2.ObjectType = "P-125"
        cls.wrong = model.to_string().encode()

    def tearDown(self):
        self.assertEqual(self.path.read_bytes(), self.original)

    def check(self, status, rules=RULES, data=None):
        if data is None:
            data = self.original
        model, spec = self.folder / "copy.ifc", self.folder / "rules.ids"
        model.write_bytes(data)
        spec.write_bytes(rules.encode())
        code = {"passed": 0, "failed": 1, "unresolved": 1, "error": 2}[status]
        result = json.loads(invoke(IDS / "scripts/periksa_ids.py", model, spec, code=code))
        self.assertEqual(result["status"], status)
        self.assertEqual(model.read_bytes(), data)
        self.assertEqual(spec.read_bytes(), rules.encode())
        if code != 2:
            self.assertEqual(result["sha256"], {
                "ifc": hashlib.sha256(data).hexdigest(), "ids": hashlib.sha256(rules.encode()).hexdigest()
            })
            return result["specifications"][0]

    def test_round_trip_and_object_counts(self):
        invoke(IDS / "scripts/uji_partisi.py", self.path)
        good = self.check("passed")
        self.assertEqual((good["id"], good["applicable"], good["passed"]), ("PARTISI-01", 3, 3))
        bad = self.check("failed", data=self.wrong)
        self.assertEqual((bad["passed"], bad["failed"], len(bad["failures"])), (2, 1, 2))
        self.assertTrue(all(issue["globalId"] == self.guid for issue in bad["failures"]))

    def test_applicability_and_optional_fields(self):
        doors = RULES.replace("IFCWALL", "IFCDOOR")
        self.assertEqual(self.check("failed", doors)["applicable"], 0)
        optional = doors.replace('minOccurs="1"', 'minOccurs="0"')
        self.assertEqual(self.check("passed", optional)["status"], "not_applicable")
        banned = RULES.replace('minOccurs="1" maxOccurs="unbounded"', 'minOccurs="0" maxOccurs="0"')
        self.assertEqual(self.check("failed", banned)["failed"], 3)
        self.assertEqual(self.check("passed", banned.replace("IFCWALL", "IFCDOOR"))["applicable"], 0)
        attributes = RULES.replace('cardinality="required"', 'cardinality="optional"')
        self.check("passed", attributes, self.no_tag)
        self.assertEqual(len(self.check("failed", attributes, self.wrong)["failures"]), 1)

    def test_wrong_schema_and_malformed_inputs(self):
        mismatch = RULES.replace('ifcVersion="IFC4"', 'ifcVersion="IFC2X3"')
        self.assertIsNone(self.check("unresolved", mismatch)["applicable"])
        self.check("error", "<ids/>")
        self.check("error", data=self.original.split(b"END-ISO-10303-21;")[0])

    def test_bcf_selects_only_p2_and_never_replaces_an_archive(self):
        path = self.folder / "p2.bcfzip"
        invoke(BCF, self.export, "--out", self.export / "p2.bcfzip", code=2)
        invoke(BCF, self.export, "--out", path)
        before = path.read_bytes()
        with BcfXml.load(path) as bcf:
            self.assertEqual(bcf.version.version_id, "2.1")
            topic, = bcf.topics.values()
            view, = topic.viewpoints.values()
            comp, = view.visualization_info.components.selection.component
            self.assertEqual(comp.ifc_guid, self.guid)
            self.assertIn(hashlib.sha256(self.original).hexdigest(), topic.topic.description)
        invoke(BCF, self.export, "--out", path, code=2)
        self.assertEqual(path.read_bytes(), before)


if __name__ == "__main__":
    unittest.main()
