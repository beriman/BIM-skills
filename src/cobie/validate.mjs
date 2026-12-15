import { date } from '../project/common.mjs';
import { blank, core, dateFields, finding, headers, missing, numeric, pickColumn, populated,
  realFields, required, rowOf, sheetNames, timestampFields } from './schema.mjs';
import { keyFields, validateRelations } from './relations.mjs';

// Interoperable terms in the V3 spreadsheet. Classification and currency are set by the project.
export const options = {
  'Attribute.Category': 'Approved|As Built|Exact Requirement|Maximum Requirement|Minimum Requirement|Requirement|Submitted'.split('|'),
  'Coordinate.Category': 'Point|Line-end-one|Line-end-two|Box-lowerleft|Box-upperright'.split('|'),
  'Coordinate.TableName': 'Component|Level|Space'.split('|'),
  'Document.ApprovalBy': 'Owner Approval|Contractor Certified|Information Only'.split('|'),
  'Document.Category': 'Certificates|Client Requirements|Closeout Submittals|Contract Drawings|Contract Modifications|Contract Specifications|Design Data|Design Review Comment|Manufacturer Field Reports|Manufacturer Instructions|Operation and Maintenance|Preconstruction Submittals|Product Data|Punch List Items|Request for Information|Requests for Information|Samples|Shop Drawings|Specifications|Test Reports'.split('|'),
  'Document.Stage': 'Approved|As Built|Exact Requirement|Maximum Requirement|Minimum Requirement|Requirement|Submitted'.split('|'),
  'Event.Category': 'One Time|Planned|Repeating'.split('|'),
  'Facility.Type': 'Facility|Project|Site'.split('|'),
  'Job.Category': 'Adjustment|Calibration|Emergency|Inspection|Operation|Project Management|Safety|ShutDown|StartUp|Testing|Trouble'.split('|'),
  'Job.Status': 'Not Yet Started|Started|Completed'.split('|'),
  'Level.Category': 'Floor|Roof|Site'.split('|'),
  'Resource.Category': 'Labor|Material|Tools|Training'.split('|'),
  'Risk.Category': 'Change|Claim|Coordination|Environmental|Function|IndoorAirQuality|Installation|RFI|Safety|Specification'.split('|'),
  'Risk.Consequence': 'Very High|High|Moderate|Low|Unknown'.split('|'),
  'Risk.LevelOfRisk': 'Very High|High|Moderate|Low|Unknown'.split('|'),
  'Risk.Likelihood': 'Has Occurred|High|Moderate|Low|Unknown'.split('|'),
  'Table': 'Attribute|Company|Component|Coordinate|Document|Event|Facility|Job|Level|Package|Resource|Risk|Space|SpaceType|System|Type|Zone'.split('|'),
  'Type.AssetType': 'Fixed|Moveable'.split('|'),
  'Zone.Category': 'Circulation Zone|Fire Alarm Zone|Historical Preservation Zone|Lighting Zone|Occupancy Zone|Ventilation Zone'.split('|'),
  'Units.Area': 'Square Inches|Square Feet|Square Miles|Square Millimeters|Square Meters|Square Kilometers'.split('|'),
  'Units.Duration': 'As required|Day|Minute|Month|Quarter|Week|Year'.split('|'),
  'Units.Linear': 'Inches|Feet|Miles|Millimeters|Meters|Kilometers'.split('|'),
  'Units.Volume': 'Cubic Feet|Cubic Meters'.split('|'),
  'Units.Weight': 'Ounces|Pounds|Tons|Grams|Kilograms|Metric Tons'.split('|'),
};

function pickLists(rows, issues) {
  const available = new Map(headers.PickList.map(key => [key, new Set()]));
  for (const [i, row] of rows.entries()) {
    for (const [field, value] of Object.entries(row)) {
      if (!available.has(field) || missing(value)) continue;
      const used = available.get(field);
      if (used.has(value)) issues.push(finding('pick_duplicate', 'PickList', i + 2, field, 'Pilihan berulang dalam satu kolom.'));
      if (typeof value !== 'string' || value.trim() !== value || /^[\p{Cf}]*[=＝]|[\p{Cc}]/u.test(value) || value.length > 32767 ||
          (options[field] && !options[field].includes(value))) {
        issues.push(finding('pick_invalid', 'PickList', i + 2, field, 'Cocokkan nilai dengan kosakata COBie V3 dan templat penerima.'));
      } else used.add(value);
    }
  }
  return available;
}

function validTimestamp(value) {
  if (date(value)) return true;
  return typeof value === 'string' && date(value.slice(0,10)) &&
    /^T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?$/.test(value.slice(10));
}

// Date-only and unzoned values are local calendar readings. Avoid machine-dependent timezone conversion.
export function timeValue(value) {
  return Date.parse(typeof value === 'string' && /T/.test(value) && !/(Z|[+-]\d\d:\d\d)$/.test(value) ? value + 'Z' : value);
}

function dms(field, value) {
  if (typeof value !== 'string') return false;
  const parts = /^(\d{1,3})°\s*(\d{1,2})['′’]\s*(\d{1,2}(?:\.\d+)?)["″”]\s*([NSEW])$/u.exec(value);
  if (!parts || Number(parts[2]) >= 60 || Number(parts[3]) >= 60) return false;
  const latitude = field === 'Latitude';
  if (!(latitude ? 'NS' : 'EW').includes(parts[4])) return false;
  return Number(parts[1]) + Number(parts[2]) / 60 + Number(parts[3]) / 3600 <= (latitude ? 90 : 180);
}

function scalar(table, field, value) {
  if (typeof value === 'string' && (value.trim() !== value || /[\p{Cc}]/u.test(value))) {
    return 'Hilangkan karakter kontrol dan spasi pada awal atau akhir nilai.';
  }
  if (typeof value === 'string' && (value.length > 32767 || /^[\p{Cf}]*[=＝]/u.test(value))) {
    return 'Gunakan nilai teks biasa maksimal 32.767 karakter tanpa awalan formula.';
  }
  if (table === 'Facility' && ['Latitude','Longitude'].includes(field) && dms(field, value)) return;
  if (table === 'Facility' && field === 'Elevation' && /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(value)) return;
  if (table === 'Job' && field === 'Priors' && Number.isSafeInteger(value) && value >= 0) return;
  if (dateFields.has(field)) {
    if (timestampFields.has(field) ? !validTimestamp(value) : !date(value)) return 'Periksa tanggal ISO 8601 pada kolom ini.';
  } else if (realFields.has(field) || ['TaskNumber', 'WarrantyDurationLabor', 'WarrantyDurationParts'].includes(field)) {
    if (!numeric(value)) return 'Gunakan angka berhingga tanpa teks satuan atau pemisah ribuan.';
    const n = Number(value);
    if (field === 'TaskNumber' && !Number.isSafeInteger(n)) return 'Gunakan nomor tugas bulat.';
    if (field === 'Latitude' && Math.abs(n) > 90 || field === 'Longitude' && Math.abs(n) > 180) return 'Periksa rentang koordinat geografis.';
    if (n < 0 && !/^(Latitude|Longitude|Elevation|Coordinate.*|.*Rotation)$/.test(field)) return 'Nilai ini harus nol atau positif.';
  } else if (typeof value !== 'string' && !['Version', 'Release'].includes(field)) {
    return 'Simpan sebagai teks agar identitas dan angka nol di depan tetap utuh.';
  }
  if (table === 'Instruction') {
    if (field === 'Title' && value !== 'COBie') return 'Isi judul pertukaran COBie.';
    if (field === 'Version' && String(value) !== '3') return 'Gunakan versi 3 untuk templat V3.';
    if (field === 'Release' && String(value) !== '1') return 'Profil ini memeriksa COBie V3 Release 1.';
    if (field === 'Region' && !/^[a-z]{2}(?:-[A-Z]{2})?$/.test(value)) return 'Gunakan kode bahasa atau wilayah seperti id-ID.';
    if (field === 'Status' && !/^IFC\s*\d[A-Z0-9_ .-]*$/i.test(value)) return 'Cantumkan versi IFC yang disepakati, misalnya IFC4.';
  }
  if (field === 'Path' && /^(?:data|javascript|vbscript):/i.test(value)) return 'Gunakan lokasi berkas dokumen yang disepakati.';
}

export function validateV3(tables) {
  const issues = [], choices = pickLists(tables.PickList ?? [], issues);
  for (const table of sheetNames) {
    const rows = tables[table] ?? [];
    const count = rows.filter(populated).length;
    if (core.includes(table) && !count) {
      issues.push(finding('required_table', table, 1, '', 'Lengkapi tabel wajib untuk pertukaran COBie V3.'));
    }
    if (table === 'Facility' && count > 1) {
      issues.push(finding('facility_count', table, 1, 'Name', 'Pisahkan setiap fasilitas ke dalam pertukaran tersendiri.'));
    }
    if (table === 'PickList') continue;
    for (const [i, record] of rows.entries()) {
      if (!populated(record)) continue;
      const add = (code, field, message) => issues.push(finding(code, table, rowOf(table, i, field), field, message));
      for (const field of headers[table]) {
        const value = record[field];
        if (missing(value)) {
          if (required[table]?.includes(field) && !keyFields[table]?.includes(field)) {
            add('required_value', field, 'Isi nilai wajib dari sumber yang berlaku.');
          } else if (!blank(value) && realFields.has(field)) {
            add('numeric_placeholder', field, 'Gunakan nilai numerik atau 0 bila pengukuran opsional ini tidak berlaku.');
          } else if (blank(value) && !required[table]?.includes(field)) {
            add('empty_cell', field, 'Periksa nilai yang kosong. Gunakan n/a atau nilai numerik sesuai ketentuan penerima bila tidak berlaku.');
          }
          continue;
        }
        const problem = scalar(table, field, value);
        if (problem) add('invalid_value', field, problem);
        const pick = pickColumn(table, field);
        if (pick && !choices.get(pick)?.has(value)) {
          add('not_in_picklist', field, 'Cocokkan nilai dengan kolom PickList ' + pick + '.');
        }
      }
      if (table === 'Attribute' && typeof record.AllowedValues === 'string' && !missing(record.AllowedValues) &&
          !record.AllowedValues.split(',').map(item => item.trim()).includes(record.Value)) {
        add('attribute_outside_list', 'Value', 'Cocokkan nilai atribut dengan daftar AllowedValues.');
      }
      if (validTimestamp(record.StartDate) && validTimestamp(record.EndDate) && timeValue(record.StartDate) > timeValue(record.EndDate)) {
        add('date_order', 'EndDate', 'Akhir mendahului awal. Periksa urutan tanggal.');
      }
    }
  }
  return issues.concat(validateRelations(tables));
}
