// Field names and order for interoperability with NIBS COBie V3, release 1.
// The first worksheet is vertical. Other sheets have one header row.
// https://nibs.org/nbims/v3/cobie/4-3/
export const headers = {
  Instruction: 'Title Version Release Status Region ExportDateTime Milestone OriginatingCompany AreaUnit CurrencyUnit DurationUnit LinearUnit VolumeUnit WeightUnit AreaMeasurementStandard CoordinateSystemDescription CoordinateSystemOrigin ClassificationSystem.Company ClassificationSystem.Facility ClassificationSystem.SpaceType ClassificationSystem.Type ClassificationSystem.System'.split(' '),
  Company: 'Name Phone Category Website Street PostalBox Town StateRegion PostalCode Country ExtSystem ExtObject ExtIdentifier Certifications Department OrganizationCode'.split(' '),
  Facility: 'Name Description Type Category Address Latitude Longitude Elevation ExtSystem ExtObject ExtIdentifier'.split(' '),
  Level: 'Name Description Category PartOf ExtSystem ExtObject ExtIdentifier Elevation Height'.split(' '),
  SpaceType: 'Name Description Category ExtSystem ExtObject ExtIdentifier'.split(' '),
  Space: 'Name Description RoomTag SpaceType.Name Level.Name PartOf ExtSystem ExtObject ExtIdentifier GrossArea NetArea UsableHeight'.split(' '),
  Zone: 'Name Description Category Space.Name PartOf ExtSystem ExtObject ExtIdentifier'.split(' '),
  Type: 'Name Description Category AssetType ExtSystem ExtObject ExtIdentifier Manufacturer ModelNumber WarrantyGuarantorParts WarrantyDurationParts WarrantyGuarantorLabor WarrantyDurationLabor WarrantyDurationUnit ModelReference NominalHeight NominalLength NominalWeight NominalWidth PurchaseCost WarrantyDescription'.split(' '),
  Component: 'Name Description AssetIdentifier BarCode SerialNumber TagNumber Type.Name Space.Name Space.SecondaryName ExtSystem ExtObject ExtIdentifier InstallationDate WarrantyStartDate'.split(' '),
  System: 'Name Description Category PartOf ExtSystem ExtObject ExtIdentifier Component.Name'.split(' '),
  Resource: 'Name Description Category ExtSystem ExtObject ExtIdentifier'.split(' '),
  Job: 'Name Description TaskNumber Category Status Table Table.Name PartOf ExtSystem ExtObject ExtIdentifier Duration DurationUnit Interval IntervalUnit Priors Resource.Name'.split(' '),
  Event: 'Name Description Category Company.Name Job.Name Table Table.Name ExtSystem ExtObject ExtIdentifier StartDate EndDate'.split(' '),
  Package: 'Name Description Category Company.Name Event.Name ExtSystem ExtObject ExtIdentifier StartDate EndDate'.split(' '),
  Risk: 'Name Description Category SpatialTable SpatialTable.Name PhysicalTable PhysicalTable.Name ProcessTable ProcessTable.Name ExtSystem ExtObject ExtIdentifier Company.Name Consequence LevelOfRisk Likelihood Mitigation'.split(' '),
  Document: 'Name Description Category Stage Table Table.Name ExtSystem ExtObject ExtIdentifier ApprovalBy Path File Reference'.split(' '),
  Attribute: 'Name Description Category Table Table.Name ExtSystem ExtObject ExtIdentifier Value Unit AllowedValues'.split(' '),
  Coordinate: 'Name Category Table Table.Name CoordinateXAxis CoordinateYAxis CoordinateZAxis ClockwiseRotation ElevationalRotation YawRotation RelativeTo ExtSystem ExtObject ExtIdentifier'.split(' '),
  PickList: 'Attribute.Category Company.Category Coordinate.Category Coordinate.TableName Document.ApprovalBy Document.Category Document.Stage Event.Category Facility.Category Facility.Type Job.Category Job.Status Level.Category Package.Category Resource.Category Risk.Category Risk.Consequence Risk.LevelOfRisk Risk.Likelihood SpaceType.Category System.Category Table Type.AssetType Type.Category Zone.Category Units.Area Units.Currency Units.Duration Units.Linear Units.Volume Units.Weight'.split(' '),
};
export const sheetNames = Object.keys(headers);
export const core = ['Instruction', 'Company', 'Facility', 'Level', 'SpaceType', 'Space', 'Type', 'Component', 'PickList'];

// The other sheets are conditional. Check their fields when a row is supplied.
// Relations and contract-specific requirements are applied separately.
export const required = {
  Instruction: headers.Instruction.filter(name => name !== 'Milestone'),
  Company: ['Name', 'Phone'],
  Facility: ['Name', 'Type', 'Address', 'Latitude', 'Longitude', 'Elevation'],
  Level: ['Name', 'Category'],
  SpaceType: ['Name'],
  Space: ['Name', 'Description', 'SpaceType.Name', 'Level.Name'],
  Zone: ['Name', 'Space.Name'],
  Type: ['Name', 'Description', 'ModelNumber', 'WarrantyDurationParts', 'WarrantyDurationLabor', 'WarrantyDurationUnit'],
  Component: ['Name', 'Description', 'Type.Name', 'Space.Name'],
  System: ['Name', 'Component.Name'],
  Resource: ['Name', 'Category'],
  Job: ['Name', 'Description', 'Category', 'Status', 'Table', 'Table.Name', 'Duration', 'DurationUnit', 'Interval', 'IntervalUnit'],
  Event: ['Name', 'Description', 'Category', 'Company.Name', 'Job.Name', 'Table', 'Table.Name', 'StartDate'],
  Package: ['Name', 'Description', 'Company.Name', 'Event.Name', 'StartDate'],
  Risk: ['Name', 'Description', 'Category', 'Company.Name', 'Consequence', 'LevelOfRisk', 'Likelihood'],
  Document: ['Name', 'Category', 'Stage', 'Table', 'Table.Name', 'ApprovalBy', 'Path'],
  Attribute: ['Name', 'Category', 'Table', 'Table.Name', 'Value', 'Unit'],
  Coordinate: ['Name', 'Category', 'Table', 'Table.Name', 'CoordinateXAxis', 'CoordinateYAxis', 'CoordinateZAxis',
    'ClockwiseRotation', 'ElevationalRotation', 'YawRotation'],
};

export const timestampFields = new Set(['ExportDateTime', 'StartDate', 'EndDate']);
export const dateFields = new Set(['ExportDateTime', 'InstallationDate', 'WarrantyStartDate', 'StartDate', 'EndDate']);
export const realFields = new Set(['Latitude', 'Longitude', 'Elevation', 'Height', 'GrossArea', 'NetArea', 'UsableHeight',
  'NominalHeight', 'NominalLength', 'NominalWeight', 'NominalWidth', 'PurchaseCost', 'Duration', 'Interval',
  'CoordinateXAxis', 'CoordinateYAxis', 'CoordinateZAxis', 'ClockwiseRotation', 'ElevationalRotation', 'YawRotation']);
export const blank = value => value == null || typeof value === 'string' && !value.trim();
export const missing = value => blank(value) || typeof value === 'string' && value.trim().toLowerCase() === 'n/a';
export const populated = row => row && Object.values(row).some(value => !blank(value));
export const rowOf = (sheet, index, field) => sheet === 'Instruction' ? Math.max(1, headers.Instruction.indexOf(field) + 1) : index + 2;
export const finding = (code, table, row, field, message) => ({ code, table, row, field, message });
export const numeric = value => typeof value === 'number' ? Number.isFinite(value) :
  typeof value === 'string' && /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) && Number.isFinite(Number(value));

const units = {
  AreaUnit: 'Units.Area', CurrencyUnit: 'Units.Currency', DurationUnit: 'Units.Duration',
  LinearUnit: 'Units.Linear', VolumeUnit: 'Units.Volume', WeightUnit: 'Units.Weight',
  IntervalUnit: 'Units.Duration', WarrantyDurationUnit: 'Units.Duration'
};
export function pickColumn(sheet, field) {
  if (field === 'Table') return sheet === 'Coordinate' ? 'Coordinate.TableName' : 'Table';
  if (Object.hasOwn(units, field)) return units[field];
  const full = sheet + '.' + field;
  return headers.PickList.includes(full) ? full : null;
}

// Produce an explicit cell for every standard column without fabricating asset measurements.
export function gridOf(tables) {
  return Object.fromEntries(sheetNames.map(name => {
    const rows = tables[name] ?? [];
    if (name === 'Instruction') return [name, headers.Instruction.map(field => [field, rows[0]?.[field] ?? ''])];
    return [name, [[...headers[name]], ...rows.map(record => headers[name].map(field => record[field] ?? ''))]];
  }));
}
