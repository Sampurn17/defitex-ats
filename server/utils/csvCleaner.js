import { parse } from 'csv-parse/sync';

const VALID_STAGES = ['Applied', 'Screening', 'Interview', 'Offer'];

const STAGE_RULES = [
  {
    stage: 'Rejected',
    patterns: [/\bnot selected\b/, /\brejected?\b/, /\bdeclined?\b/, /\bwithdr/, /\bno longer\b/, /\bdropped\b/],
  },
  {
    stage: 'Offer',
    patterns: [/\boffer(ed)?\b/, /\bselected\b/, /\bhired\b/, /\baccepted\b/],
  },
  {
    stage: 'Interview',
    patterns: [/\binterview(ing)?\b/, /\btech(\s*round)?\b/, /\bpanel\b/, /\bonsite\b/, /\bfinal(\s*round)?\b/],
  },
  {
    stage: 'Screening',
    patterns: [/\bphone\s*screen\b/, /\bscreen(ing)?\b/, /\bshortlist(ed)?\b/, /\bhr\s*round\b/, /\breview\b/, /\binitial\b/],
  },
  {
    stage: 'Applied',
    patterns: [/\bapplied\b/, /\bnew\b/, /\bapplication\b/, /\breceived\b/, /\binbound\b/],
  },
];

const collapseSpaces = (value) => String(value ?? '').trim().replace(/\s+/g, ' ');

/**
 * Convert messy name strings like "  jANE   dOE " to "Jane Doe".
 */
export const normalizeName = (rawName) => {
  const cleaned = collapseSpaces(rawName);
  if (!cleaned) return '';

  return cleaned
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

/**
 * Normalize email to trimmed lowercase.
 */
export const normalizeEmail = (rawEmail) => collapseSpaces(rawEmail).toLowerCase();

/**
 * Normalize messy stage strings into one of the 5 valid ATS stages.
 */
export const normalizeStage = (rawStage) => {
  const cleaned = collapseSpaces(rawStage).toLowerCase();
  if (!cleaned) {
    return { stage: 'Applied', changed: false };
  }

  const exactMatch = VALID_STAGES.find((s) => s.toLowerCase() === cleaned);
  if (exactMatch) {
    return { stage: exactMatch, changed: exactMatch !== collapseSpaces(rawStage) };
  }

  for (const rule of STAGE_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(cleaned))) {
      return { stage: rule.stage, changed: true };
    }
  }

  return { stage: 'Applied', changed: true, fallback: true };
};

/**
 * Convert text notice periods ("immediate", "15 days", "2 weeks", "1 month") into days.
 */
export const parseNoticePeriodDays = (rawNotice) => {
  const cleaned = collapseSpaces(rawNotice).toLowerCase();
  if (!cleaned || ['na', 'n/a', 'none', 'nil', '-', 'immediate', 'immediately', 'now', 'asap', 'available'].includes(cleaned)) {
    return 0;
  }

  const numericMatch = cleaned.match(/(\d+(?:\.\d+)?)/);
  if (!numericMatch) {
    return 0;
  }

  const value = parseFloat(numericMatch[1]);
  if (cleaned.includes('month') || /\bmo\b/.test(cleaned)) {
    return Math.round(value * 30);
  }
  if (cleaned.includes('week') || /\bwk/.test(cleaned)) {
    return Math.round(value * 7);
  }

  return Math.max(0, Math.round(value));
};

/**
 * Parse a delimited skills cell into a clean string array.
 */
export const parseSkills = (rawSkills) => {
  if (Array.isArray(rawSkills)) {
    return rawSkills.map(collapseSpaces).filter(Boolean);
  }
  const cleaned = collapseSpaces(rawSkills);
  if (!cleaned) return [];

  return cleaned
    .split(/[,;|]+/)
    .map(collapseSpaces)
    .filter(Boolean);
};

const normalizeHeaderKey = (key) => key.toLowerCase().replace(/[^a-z0-9]/g, '');

const getField = (row, aliases) => {
  for (const [key, value] of Object.entries(row)) {
    if (aliases.includes(normalizeHeaderKey(key))) {
      return value;
    }
  }
  return undefined;
};

/**
 * Parse a CSV buffer and clean/normalize all candidate rows.
 * Returns { validRows, skipped, cleaningLog }.
 */
export const parseAndCleanCandidateCsv = (buffer) => {
  const records = parse(buffer, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
    relax_column_count: true,
  });

  const validRows = [];
  const cleaningLog = [];
  const seenEmails = new Map();
  let skipped = 0;

  records.forEach((rawRow, index) => {
    const rowNum = index + 2; // 1-based header + 1
    const rawName = getField(rawRow, ['name', 'fullname', 'candidatename', 'candidate']);
    const rawEmail = getField(rawRow, ['email', 'emailaddress', 'mail']);
    const rawPhone = getField(rawRow, ['phone', 'phonenumber', 'mobile', 'contact']);
    const rawJobTitle = getField(rawRow, ['jobtitle', 'job', 'role', 'position', 'roleapplied']);
    const rawStage = getField(rawRow, ['stage', 'status', 'hiringstage', 'pipeline']);
    const rawNotice = getField(rawRow, ['noticeperioddays', 'noticeperiod', 'notice', 'availability']);
    const rawSkills = getField(rawRow, ['skills', 'skillset', 'tags', 'techstack']);
    const rawNotes = getField(rawRow, ['notes', 'note', 'comments', 'comment', 'remarks']);

    const name = normalizeName(rawName);
    const email = normalizeEmail(rawEmail);

    if (!name || !email) {
      skipped += 1;
      const missing = !name && !email ? 'name and email' : !name ? 'name' : 'email';
      cleaningLog.push(`Row ${rowNum}: Skipped (missing ${missing}).`);
      return;
    }

    const rowNotes = [];
    if (rawName && collapseSpaces(rawName) !== name) {
      rowNotes.push(`name formatted "${collapseSpaces(rawName)}" -> "${name}"`);
    }
    if (rawEmail && String(rawEmail).trim() !== email) {
      rowNotes.push(`email lowercased -> "${email}"`);
    }

    const { stage, changed: stageChanged, fallback } = normalizeStage(rawStage);
    if (stage === 'Rejected') {
      skipped += 1;
      cleaningLog.push(
        `Row ${rowNum} (${email}): Skipped (rejected stage "${collapseSpaces(rawStage)}").`
      );
      return;
    }
    if (stageChanged && rawStage) {
      rowNotes.push(
        fallback
          ? `unrecognized stage "${collapseSpaces(rawStage)}" defaulted to "${stage}"`
          : `stage "${collapseSpaces(rawStage)}" -> "${stage}"`
      );
    }

    const noticePeriodDays = parseNoticePeriodDays(rawNotice);
    if (rawNotice && String(noticePeriodDays) !== collapseSpaces(rawNotice)) {
      rowNotes.push(`notice "${collapseSpaces(rawNotice)}" -> ${noticePeriodDays} days`);
    }

    if (seenEmails.has(email)) {
      cleaningLog.push(
        `Row ${rowNum} (${email}): duplicate email in file, merged with row ${seenEmails.get(email)} (later row wins).`
      );
    } else {
      seenEmails.set(email, rowNum);
    }

    if (rowNotes.length > 0) {
      cleaningLog.push(`Row ${rowNum} (${email}): ${rowNotes.join('; ')}.`);
    }

    validRows.push({
      rowNum,
      name,
      email,
      phone: collapseSpaces(rawPhone),
      jobTitle: normalizeName(rawJobTitle),
      stage,
      noticePeriodDays,
      skills: parseSkills(rawSkills),
      notes: collapseSpaces(rawNotes),
    });
  });

  return { validRows, skipped, cleaningLog };
};
