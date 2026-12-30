export type ResultSheetLayoutMode = 'dual-same' | 'dual-different' | 'single-portrait';
export type ResultColumnAlign = 'left' | 'center' | 'right';

export interface ResultSheetColumn {
  id: string;
  label: string;
  align: ResultColumnAlign;
  widthPercent: number;
  isSubjectCol?: boolean;
}

export interface ResultSheetRow {
  id: string;
  cells: Record<string, string>;
  isTotalRow?: boolean;
}

export interface ResultSheetStudent {
  name: string;
  roll: string;
  branch: string;
  comment: string;
  merit: string;
}

export interface ResultSheetConfig {
  /* Layout & Print */
  layoutMode: ResultSheetLayoutMode;
  showCutGuide: boolean;
  showOuterBorder: boolean;
  fontFamily?: string;
  fontSizeScale: number; // 0.75..1.4
  rowHeightPx: number; // 18..48

  /* Optional Logo */
  logoDataUrl: string;
  logoSizePx: number;

  /* Header Texts & Colors */
  institutionName: string;
  institutionColor: string;
  examTitle: string;
  examTitleColor: string;
  classText: string;
  classTextColor: string;
  branchLabel: string;
  branchTextColor: string;

  /* Shared Label & Color Styling */
  labelColor: string;
  nameLabel: string;
  rollLabel: string;
  commentLabel: string;
  meritLabel: string;
  leftSignatureLabel: string;
  rightSignatureLabel: string;
  signatureColor: string;
  tableBorderColor: string;
  headerBgColor: string;

  /* Students */
  student1: ResultSheetStudent;
  student2: ResultSheetStudent;

  /* Dynamic Table Structure */
  columns: ResultSheetColumn[];
  rows: ResultSheetRow[];
  /** Used in dual-different mode: overrides non-subject cells for copy #2 (rowId -> colId -> value) */
  student2Cells: Record<string, Record<string, string>>;
}

export const RESULT_SHEET_STORAGE_KEY = 'hemal_result_sheet_v1';

export const DEFAULT_SUBJECT_ROWS: Array<{ text: string; isTotalRow?: boolean }> = [
  { text: 'বাংলা ১ম' },
  { text: 'বাংলা ২য়' },
  { text: 'ইংরেজি ১ম' },
  { text: 'ইংরেজি ২য়' },
  { text: 'গণিত' },
  { text: 'বিজ্ঞান' },
  { text: 'বা:ও বি:প:' },
  { text: 'ধর্ম' },
  { text: 'ছবি অংকন' },
  { text: '১ম সে.মি.\n১০%' },
  { text: '২য় সে.মি.\n১০%' },
  { text: '৩য় সে.মি.\n১০%' },
  { text: 'চূড়ান্ত সে.মি' },
  { text: 'মোট নম্বর', isTotalRow: true },
];

export function createDefaultResultSheetConfig(): ResultSheetConfig {
  const columns: ResultSheetColumn[] = [
    { id: 'col_subject', label: 'বিষয়ের নাম', align: 'center', widthPercent: 24, isSubjectCol: true },
    { id: 'col_total', label: 'মোট নম্বর', align: 'center', widthPercent: 19 },
    { id: 'col_obtained', label: 'প্রাপ্ত নম্বর', align: 'center', widthPercent: 21 },
    { id: 'col_point', label: 'প্রাপ্ত পয়েন্ট', align: 'center', widthPercent: 20 },
    { id: 'col_grade', label: 'প্রাপ্ত গ্রেড', align: 'center', widthPercent: 16 },
  ];

  const rows: ResultSheetRow[] = DEFAULT_SUBJECT_ROWS.map((item, idx) => ({
    id: `row_${idx + 1}`,
    cells: {
      col_subject: item.text,
      col_total: '',
      col_obtained: '',
      col_point: '',
      col_grade: '',
    },
    isTotalRow: Boolean(item.isTotalRow),
  }));

  return {
    layoutMode: 'dual-same',
    showCutGuide: true,
    showOuterBorder: false,
    fontSizeScale: 1,
    rowHeightPx: 36,

    logoDataUrl: '',
    logoSizePx: 44,

    institutionName: 'দি রেইনবো একাডেমি',
    institutionColor: '#E60000',
    examTitle: 'চূড়ান্ত সেমিস্টার পরীক্ষার রেজাল্ট- ২০২৬ খ্রি.',
    examTitleColor: '#0B6623',
    classText: 'শ্রেণি: ৩য়/৪র্থ/৫ম',
    classTextColor: '#002080',
    branchLabel: 'শাখা:',
    branchTextColor: '#E60000',

    labelColor: '#002080',
    nameLabel: 'নাম:',
    rollLabel: 'রোল:',
    commentLabel: 'মন্তব্য:',
    meritLabel: 'মেধাস্থান:',
    leftSignatureLabel: 'শ্রেণি শিক্ষকের স্বাক্ষর',
    rightSignatureLabel: 'প্রধান শিক্ষকের স্বাক্ষর',
    signatureColor: '#E60000',
    tableBorderColor: '#111827',
    headerBgColor: '#FFFFFF',

    student1: {
      name: '',
      roll: '',
      branch: '',
      comment: '',
      merit: '',
    },
    student2: {
      name: '',
      roll: '',
      branch: '',
      comment: '',
      merit: '',
    },

    columns,
    rows,
    student2Cells: {},
  };
}

export function isSafeResultLogoUrl(url: string): boolean {
  if (!url) return true;
  return /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/i.test(url);
}

/** Distributes column widths evenly when adding/removing columns if total drifts far from 100%. */
export function normalizeColumnWidths(columns: ResultSheetColumn[]): ResultSheetColumn[] {
  if (columns.length === 0) return columns;
  const total = columns.reduce((sum, c) => sum + (c.widthPercent > 0 ? c.widthPercent : 1), 0);
  if (total <= 0) {
    const even = Math.round((100 / columns.length) * 10) / 10;
    return columns.map((c) => ({ ...c, widthPercent: even }));
  }
  return columns.map((c) => ({
    ...c,
    widthPercent: Math.round(((c.widthPercent > 0 ? c.widthPercent : 1) / total) * 1000) / 10,
  }));
}

export function addResultColumn(
  config: ResultSheetConfig,
  label = 'নতুন কলাম'
): ResultSheetConfig {
  const colId = `col_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const newCol: ResultSheetColumn = {
    id: colId,
    label,
    align: 'center',
    widthPercent: Math.max(10, Math.round(100 / (config.columns.length + 1))),
  };
  const nextColumns = normalizeColumnWidths([...config.columns, newCol]);
  const nextRows = config.rows.map((r) => ({
    ...r,
    cells: { ...r.cells, [colId]: '' },
  }));
  return { ...config, columns: nextColumns, rows: nextRows };
}

export function removeResultColumn(
  config: ResultSheetConfig,
  colId: string
): ResultSheetConfig {
  if (config.columns.length <= 1) return config;
  const nextColumns = normalizeColumnWidths(config.columns.filter((c) => c.id !== colId));
  const nextRows = config.rows.map((r) => {
    const cells = { ...r.cells };
    delete cells[colId];
    return { ...r, cells };
  });
  const nextStudent2Cells: Record<string, Record<string, string>> = {};
  for (const [rowId, rowMap] of Object.entries(config.student2Cells)) {
    const copied = { ...rowMap };
    delete copied[colId];
    nextStudent2Cells[rowId] = copied;
  }
  return {
    ...config,
    columns: nextColumns,
    rows: nextRows,
    student2Cells: nextStudent2Cells,
  };
}

export function moveResultColumn(
  config: ResultSheetConfig,
  colId: string,
  direction: -1 | 1
): ResultSheetConfig {
  const idx = config.columns.findIndex((c) => c.id === colId);
  const nextIdx = idx + direction;
  if (idx < 0 || nextIdx < 0 || nextIdx >= config.columns.length) return config;
  const next = [...config.columns];
  const [moved] = next.splice(idx, 1);
  next.splice(nextIdx, 0, moved);
  return { ...config, columns: next };
}

export function addResultRow(
  config: ResultSheetConfig,
  subjectLabel = 'নতুন বিষয়',
  isTotalRow = false
): ResultSheetConfig {
  const rowId = `row_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const subjectCol = config.columns.find((c) => c.isSubjectCol) || config.columns[0];
  const cells: Record<string, string> = {};
  for (const c of config.columns) {
    cells[c.id] = c.id === subjectCol?.id ? subjectLabel : '';
  }
  const newRow: ResultSheetRow = { id: rowId, cells, isTotalRow };

  // Insert normal subject rows just before the final total row (if one exists)
  const lastIdx = config.rows.length - 1;
  if (!isTotalRow && lastIdx >= 0 && config.rows[lastIdx].isTotalRow) {
    const nextRows = [...config.rows];
    nextRows.splice(lastIdx, 0, newRow);
    return { ...config, rows: nextRows };
  }
  return { ...config, rows: [...config.rows, newRow] };
}

export function removeResultRow(
  config: ResultSheetConfig,
  rowId: string
): ResultSheetConfig {
  if (config.rows.length <= 1) return config;
  const nextRows = config.rows.filter((r) => r.id !== rowId);
  const nextStudent2Cells = { ...config.student2Cells };
  delete nextStudent2Cells[rowId];
  return { ...config, rows: nextRows, student2Cells: nextStudent2Cells };
}

export function moveResultRow(
  config: ResultSheetConfig,
  rowId: string,
  direction: -1 | 1
): ResultSheetConfig {
  const idx = config.rows.findIndex((r) => r.id === rowId);
  const nextIdx = idx + direction;
  if (idx < 0 || nextIdx < 0 || nextIdx >= config.rows.length) return config;
  const next = [...config.rows];
  const [moved] = next.splice(idx, 1);
  next.splice(nextIdx, 0, moved);
  return { ...config, rows: next };
}

export function clearAllResultMarks(config: ResultSheetConfig): ResultSheetConfig {
  const subjectColId = (config.columns.find((c) => c.isSubjectCol) || config.columns[0])?.id;
  const nextRows = config.rows.map((r) => {
    const nextCells: Record<string, string> = {};
    for (const c of config.columns) {
      nextCells[c.id] = c.id === subjectColId ? r.cells[c.id] || '' : '';
    }
    return { ...r, cells: nextCells };
  });
  return {
    ...config,
    rows: nextRows,
    student2Cells: {},
    student1: { name: '', roll: '', branch: '', comment: '', merit: '' },
    student2: { name: '', roll: '', branch: '', comment: '', merit: '' },
  };
}

export function loadSavedResultSheetConfig(): ResultSheetConfig {
  const defaults = createDefaultResultSheetConfig();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(RESULT_SHEET_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ResultSheetConfig>;
    return {
      ...defaults,
      ...parsed,
      logoDataUrl:
        typeof parsed.logoDataUrl === 'string' && isSafeResultLogoUrl(parsed.logoDataUrl)
          ? parsed.logoDataUrl
          : '',
      fontSizeScale:
        typeof parsed.fontSizeScale === 'number'
          ? Math.max(0.7, Math.min(1.3, parsed.fontSizeScale))
          : defaults.fontSizeScale,
      rowHeightPx:
        typeof parsed.rowHeightPx === 'number'
          ? Math.max(16, Math.min(52, parsed.rowHeightPx))
          : defaults.rowHeightPx,
      columns:
        Array.isArray(parsed.columns) && parsed.columns.length > 0
          ? parsed.columns
          : defaults.columns,
      rows:
        Array.isArray(parsed.rows) && parsed.rows.length > 0
          ? parsed.rows
          : defaults.rows,
      student1: { ...defaults.student1, ...(parsed.student1 || {}) },
      student2: { ...defaults.student2, ...(parsed.student2 || {}) },
      student2Cells:
        parsed.student2Cells && typeof parsed.student2Cells === 'object'
          ? parsed.student2Cells
          : {},
    };
  } catch {
    return defaults;
  }
}

export function persistResultSheetConfig(config: ResultSheetConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RESULT_SHEET_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}
