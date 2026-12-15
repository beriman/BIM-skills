"""Read-only checks. Run python3 test/read_project_xlsx.py from the repository."""

import json
import runpy
import subprocess
import sys
import unittest
from pathlib import Path
from unittest.mock import Mock
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts/read-project-xlsx.py"
REGISTER = ROOT / "templates/Register-BIM.xlsx"
PROJECT = ROOT / "templates/Proyek-BIM.xlsx"
reader = runpy.run_path(str(SCRIPT))
HEADER = '<row r="5"><c r="B5" t="str"><v>ID</v></c><c r="C5" t="str"><v>Nilai</v></c></row>'


def parse_rows(contents, header=HEADER, *, cells=1000, text=1000):
    sheet = ET.fromstring(
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        '<sheetData><row r="3"><c r="B3"><f>1+1</f></c></row>'
        f'{header}{contents}</sheetData></worksheet>')
    return reader["table"](sheet, "Data", ["P-01"], {"cells": cells, "text": text})


class InputTest(unittest.TestCase):
    def test_sparse_cells_preserve_types_and_internal_blanks(self):
        rows = parse_rows(
            '<row r="6"><c r="A6"><v>23</v></c><c r="B6" t="s"><v>0</v></c><c r="C6"><v>45678</v></c></row>'
            '<row r="8"><c r="B8" t="inlineStr"><is><r><t>Luas </t></r><r><t>m²</t></r></is></c>'
            '<c r="C8" t="b"><v>0</v></c><c r="Z8" s="5"/></row>'
            '<row r="9"><c r="C9"><v>-1.25e2</v></c></row><row r="12"><c r="C12"/></row>')
        self.assertEqual(rows, [["ID", "Nilai"], ["P-01", 45678], [None, None], ["Luas m²", False], [None, -125]])
        self.assertIs(rows[3][1], False)

    def test_formulas_broken_references_and_errors_rejected(self):
        for body in ['<f>3+5</f><v>8</v>', '<f t="shared"/>', '<v>NaN</v>', '<v>1e400</v>', '<v>1</v><v>2</v>']:
            with self.subTest(body=body), self.assertRaisesRegex(ValueError, "Data!B6"):
                parse_rows(f'<row r="6"><c r="B6">{body}</c></row>')
        for kind, raw in [("e", "#VALUE!"), ("b", "3"), ("s", "-1"), ("s", "1"), ("d", "2026-02-29"),
                          ("d", "2026-10-21T01:00:00Z"), ("d", "2026-10-21T00:00:00+07:00")]:
            with self.subTest(kind=kind), self.assertRaisesRegex(ValueError, "Data!C6"):
                parse_rows(f'<row r="6"><c r="C6" t="{kind}"><v>{raw}</v></c></row>')

    def test_date_variants_without_time_shift(self):
        rows = parse_rows('<row r="6"><c r="B6" t="d"><v>2026-10-21T00:00:00.000Z</v></c>'
                          '<c r="C6" t="d"><v>2024-02-29</v></c></row>')
        self.assertEqual(rows[1], ["2026-10-21", "2024-02-29"])

    def test_bad_coordinates_or_headers_are_not_silently_dropped(self):
        for body in ['<c r="C7"/>', '<c r="D6"><v>2</v></c>', '<c r="C6"/><c r="C6"/>', '<c/>']:
            with self.subTest(body=body), self.assertRaises(ValueError):
                parse_rows(f'<row r="6">{body}</row>')
        for header in ["", HEADER.replace("C5", "D5"), HEADER.replace("Nilai", "ID")]:
            with self.subTest(header=header), self.assertRaises(ValueError):
                parse_rows('<row r="6"><c r="C6"><v>2</v></c></row>', header=header)

    def test_limits_before_padding_sparse_rows(self):
        with self.assertRaisesRegex(ValueError, "500.000"):
            parse_rows('<row r="10000"><c r="C10000"><v>2</v></c></row>', cells=8)
        with self.assertRaisesRegex(ValueError, "8 MiB"):
            parse_rows("", text=3)
        with self.assertRaisesRegex(ValueError, "10.000"):
            parse_rows('<row r="10006"><c r="C10006"><v>9</v></c></row>')

    def test_external_and_missing_relationships(self):
        fake = Mock()
        fake.namelist.return_value = ["xl/_rels/workbook.xml.rels", "xl/styles.xml"]
        for target in ["https://example.invalid/a", "missing.xml", "../../xl/styles.xml"]:
            fake.read.return_value = (
                '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                f'<Relationship Id="r1" Type="styles" Target="{target}"/></Relationships>').encode()
            with self.subTest(target=target), self.assertRaises(ValueError):
                reader["relationships"](fake)

    def test_sheet_names_targets_and_date_system(self):
        with ZipFile(REGISTER) as book:
            workbook = reader["xml"](book, "xl/workbook.xml", reader["MAIN"] + "workbook")
            rels = reader["relationships"](book)
        targets = reader["sheet_targets"]
        self.assertEqual(list(targets(workbook, rels)), ["Register", "Katalog", "Contoh"])
        with self.assertRaisesRegex(ValueError, "relasi"):
            targets(workbook, {})
        metadata = ET.fromstring(
            f'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="{reader["REL"]}">'
            '<sheets><sheet name="ARS" r:id="A"/><sheet name="ars" r:id="B"/></sheets></workbook>')
        kind = reader["REL"] + "/worksheet"
        with self.assertRaisesRegex(ValueError, "ganda"):
            targets(metadata, {"A": (kind, "s1"), "B": (kind, "s2")})
        date_1904 = ET.fromstring(
            '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            '<workbookPr date1904="1"/></workbook>')
        with self.assertRaisesRegex(ValueError, "1904"):
            targets(date_1904, rels)

    def test_real_template_catalog_and_register_rejection(self):
        with ZipFile(REGISTER) as book:
            cat = reader["xml"](book, "xl/worksheets/sheet2.xml", reader["MAIN"] + "worksheet")
            rows = reader["table"](cat, "Katalog", [], {"text": 100000, "cells": 500})
            self.assertEqual(len(rows), 41)
            self.assertEqual(rows[1][-1], "bim-lengkap")
        result = subprocess.run([sys.executable, SCRIPT, REGISTER], capture_output=True, text=True)
        self.assertEqual(result.returncode, 2)
        self.assertEqual(result.stdout, "")
        self.assertIn("Register!B5 berisi formula", result.stderr)

    @unittest.skipUnless(PROJECT.exists(), "Templat proyek belum tersedia")
    def test_project_template_cli(self):
        result = subprocess.run([sys.executable, SCRIPT, PROJECT], capture_output=True, encoding="utf-8")
        self.assertEqual(result.returncode, 0, result.stderr)
        tables = json.loads(result.stdout)
        self.assertTrue(tables)
        for name, rows in tables.items():
            self.assertTrue(all(len(row) == len(rows[0]) for row in rows), name)


if __name__ == "__main__":
    unittest.main()
