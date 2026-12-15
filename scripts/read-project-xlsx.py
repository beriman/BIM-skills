"""Read the BIM input tables only. No formula engine, macros, network or writes."""

import json
import math
import posixpath
import re
import sys
import zlib
from datetime import date
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import BadZipFile, ZipFile

MB = 1024 * 1024
MAIN = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PACKAGE = "{http://schemas.openxmlformats.org/package/2006/relationships}"


def xml(book, path, tag):
    try:
        raw = book.read(path)
    except KeyError:
        raise ValueError(f"Bagian XLSX tidak ditemukan. Periksa {path}.")
    try:
        data = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise ValueError(f"Gunakan XML UTF-8 untuk bagian XLSX {path}.")
    if "<!DOCTYPE" in data:
        raise ValueError("Deklarasi DTD tidak didukung di XLSX.")
    root = ET.fromstring(data)
    if root.tag != tag:
        raise ValueError(f"Format XML tidak dikenali di {path}.")
    return root


def relationships(book):
    # Targets can be relative to the owning part or absolute within the ZIP.
    workbook = {}
    members = set(book.namelist())
    for name in sorted(members):
        if not name.endswith(".rels"):
            continue
        base = posixpath.dirname(posixpath.dirname(name))
        seen = set()
        for rel in xml(book, name, PACKAGE + "Relationships"):
            target, rid, kind = (rel.get(key, "") for key in ("Target", "Id", "Type"))
            if rel.get("TargetMode", "Internal") != "Internal" or ":" in target or "\\" in target:
                raise ValueError("Hapus tautan eksternal dari buku kerja sebelum mengimpor.")
            part = posixpath.normpath(posixpath.join(base, target)).lstrip("/")
            if (not rid or not target or not kind or rid in seen or part.startswith("../") or
                    part not in members or "vbaProject" in kind or "externalLink" in kind):
                raise ValueError(f"Relasi XLSX tidak valid di {name}.")
            seen.add(rid)
            if name == "xl/_rels/workbook.xml.rels":
                workbook[rid] = (kind, part)
    return workbook


def string_value(node):
    # Rich text runs are concatenated without phonetic annotations.
    return "".join(t.text or "" for t in node.iterfind(MAIN + "t")) + "".join(
        t.text or "" for t in node.iterfind(f"{MAIN}r/{MAIN}t")
    )


def cell_value(cell, strings, location):
    if cell.find(MAIN + "f") is not None:
        raise ValueError(f"{location} berisi formula. Tempel nilai saja di tabel masukan.")
    kind = cell.get("t", "n")
    raw = cell.findtext(MAIN + "v")
    inline = cell.find(MAIN + "is")
    if len(cell.findall(MAIN + "v")) > 1 or (inline is not None and (kind != "inlineStr" or raw is not None)):
        raise ValueError(f"{location} memiliki lebih dari satu nilai.")
    if kind == "inlineStr" and inline is not None:
        return string_value(inline) or None
    if kind == "str":
        return raw or None
    # OOXML may use an ISO date instead of a 1900-calendar serial. We handle days only.
    if kind == "d" and raw and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}(?:T00:00:00(?:\.0+)?Z?)?", raw):
        try:
            return date.fromisoformat(raw[:10]).isoformat()
        except ValueError:
            pass
    if kind == "s" and raw and re.fullmatch(r"[0-9]{1,9}", raw) and int(raw) < len(strings):
        return strings[int(raw)] or None
    if kind == "b" and raw in ("0", "1", "false", "true"):
        return raw in ("1", "true")
    if kind == "n":
        if not raw:
            return None
        if re.fullmatch(r"[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?", raw):
            number = float(raw)
            if math.isfinite(number):
                return number
    raise ValueError(f"{location} tidak valid. Gunakan teks, angka, tanggal Excel atau nilai logis.")


def table(sheet, name, strings, budget):
    rows = []
    previous = width = 0
    for row in sheet.iterfind(f"{MAIN}sheetData/{MAIN}row"):
        if not re.fullmatch(r"[1-9][0-9]{0,6}", row.get("r", "")):
            raise ValueError(f"Nomor baris tidak valid di lembar {name}.")
        number = int(row.get("r"))
        if number <= previous:
            raise ValueError(f"{name} memiliki nomor baris berulang atau tidak berurutan.")
        previous = number
        if number < 5:
            continue
        fields = {}
        seen = set()
        for cell in row.iterfind(MAIN + "c"):
            ref = cell.get("r", "")
            match = re.fullmatch(r"([A-Z]{1,3})([1-9][0-9]{0,6})", ref)
            if not match or int(match[2]) != number or ref in seen:
                raise ValueError(f"Alamat sel tidak valid atau berulang di {name} baris {number}.")
            seen.add(ref)
            if match[1] == "A":
                continue
            value = cell_value(cell, strings, f"{name}!{ref}")
            if value is None:
                continue
            index = 0
            for letter in match[1]:
                index = 26 * index + ord(letter) - 64
            if index > 65 or number > 10005:
                raise ValueError(f"{name}!{ref} melewati batas 64 kolom atau 10.000 baris data.")
            if isinstance(value, str):
                budget["text"] -= len(value.encode())
                if budget["text"] < 0:
                    raise ValueError("Teks masukan melebihi 8 MiB. Pisahkan paket proyek.")
            fields[index - 2] = value
        if not fields:
            continue
        if number == 5:
            width = max(fields) + 1
            if (len(fields) != width or not all(isinstance(v, str) and v.strip() for v in fields.values())
                    or len({v.casefold() for v in fields.values()}) != width):
                raise ValueError(f"Lengkapi judul kolom {name} mulai B5.")
        elif not rows or max(fields) >= width:
            raise ValueError(f"Periksa judul kolom {name} di B5 dan data pada baris {number}.")
        count = number - 4 - len(rows)
        budget["cells"] -= count * width
        if budget["cells"] < 0:
            raise ValueError("Tabel melebihi 500.000 sel. Pisahkan paket proyek.")
        rows.extend([None] * width for _ in range(count))
        for col, value in fields.items():
            rows[-1][col] = value
    if not rows:
        raise ValueError(f"{name} tidak memiliki judul kolom di B5.")
    return rows


def sheet_targets(workbook, rels):
    props = workbook.find(MAIN + "workbookPr")
    if props is not None and props.get("date1904", "false") not in ("false", "0"):
        raise ValueError("Gunakan sistem tanggal Excel 1900. Kalender 1904 tidak didukung.")
    targets = {}
    names_seen, parts_seen = set(), set()
    for node in workbook.iterfind(f"{MAIN}sheets/{MAIN}sheet"):
        name = node.get("name", "")
        kind, part = rels.get(node.get(f"{{{REL}}}id"), (None, None))
        if not name.strip() or name.casefold() in names_seen or kind != REL + "/worksheet" or part in parts_seen:
            raise ValueError(f"Lembar {name} memiliki nama ganda atau relasi tidak valid.")
        names_seen.add(name.casefold())
        parts_seen.add(part)
        targets[name] = part
    if not targets:
        raise ValueError("Buku kerja tidak memiliki lembar masukan.")
    return targets


def read_tables(path):
    if path.suffix.lower() != ".xlsx" or path.is_symlink() or not path.is_file() or path.stat().st_size > 16 * MB:
        raise ValueError("Pilih berkas .xlsx lokal biasa berukuran maksimal 16 MiB.")
    with ZipFile(path) as book:
        names = book.namelist()
        if len(names) > 1000 or sum(f.file_size for f in book.infolist()) > 48 * MB:
            raise ValueError("Isi XLSX terlalu besar. Pisahkan paket proyek.")
        if len(set(names)) != len(names) or any(
            name.lower().endswith("vbaproject.bin") or name.startswith(("xl/macrosheets/", "xl/externalLinks/"))
            for name in names
        ):
            raise ValueError("Gunakan XLSX tanpa bagian ganda, makro atau tautan eksternal.")
        workbook = xml(book, "xl/workbook.xml", MAIN + "workbook")
        rels = relationships(book)
        targets = sheet_targets(workbook, rels)
        shared = [part for kind, part in rels.values() if kind == REL + "/sharedStrings"]
        if len(shared) > 1:
            raise ValueError("Tabel teks XLSX berulang.")
        strings = [string_value(t) for t in xml(book, shared[0], MAIN + "sst").iterfind(MAIN + "si")] if shared else []
        budget = {"cells": 500_000, "text": 8 * MB}
        return {name: table(xml(book, part, MAIN + "worksheet"), name, strings, budget)
                for name, part in targets.items()}


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    try:
        if len(sys.argv) != 2:
            raise ValueError("Jalankan python scripts/read-project-xlsx.py proyek.xlsx")
        result = read_tables(Path(sys.argv[1]))
        print(json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(",", ":")))
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(2)
    except (OSError, BadZipFile, RuntimeError, ET.ParseError, LookupError, zlib.error, EOFError):
        print("XLSX tidak terbaca atau rusak. Simpan ulang tanpa enkripsi.", file=sys.stderr)
        sys.exit(2)
