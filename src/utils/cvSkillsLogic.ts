export interface ComputerSkillCategory {
  category: string;
  skills: string[];
}

export const CV_COMPUTER_SKILL_CATEGORIES: ComputerSkillCategory[] = [
  {
    category: 'অফিস ও টাইপিং (Office & Typing)',
    skills: [
      'MS Word (Document Formatting & Printing)',
      'MS Excel (Formula, Data Entry & Reporting)',
      'MS PowerPoint (Presentation Design)',
      'MS Access (Basic Database Management)',
      'Google Docs, Sheets & Drive',
      'Bangla Typing (Bijoy & Avro)',
      'English Fast Typing (30+ WPM)',
    ],
  },
  {
    category: 'ডিজাইন ও মিডিয়া (Design & Media)',
    skills: [
      'Adobe Photoshop (Photo Edit & Retouching)',
      'Adobe Illustrator (Vector & Print Design)',
      'Canva (Social Media & Poster Design)',
      'Video Editing (CapCut / Premiere Basic)',
      'AutoCAD (2D Drafting Basic)',
    ],
  },
  {
    category: 'ইন্টারনেট ও অনলাইন সার্ভিস',
    skills: [
      'Email Communication & Internet Browsing',
      'Online Application, NID & Form Fill-up',
      'Data Entry & PDF Conversion (Merge/Split)',
      'Printing, Scanning & Photocopy Operation',
      'Social Media Management & Marketing',
    ],
  },
  {
    category: 'হিসাব ও টেকনিক্যাল',
    skills: [
      'Tally / Basic Accounting Software',
      'Computer Hardware & Troubleshooting',
      'Windows OS & Software Installation',
      'Basic Networking & Wi-Fi Setup',
      'Web Design Basics (HTML / CSS)',
    ],
  },
];

export const ALL_PRESET_COMPUTER_SKILLS: string[] = CV_COMPUTER_SKILL_CATEGORIES.flatMap(
  (group) => group.skills
);

export interface FormattedExperienceLine {
  text: string;
  isBullet: boolean;
}

/**
 * Splits a multi-line experience description into clean renderable lines.
 * Preserves blank spacer lines and detects manual bullets (•, -, *, ➢).
 */
export function parseExperienceLines(raw: string): FormattedExperienceLine[] {
  const normalized = raw.replace(/\r\n/g, '\n');
  return normalized.split('\n').map((line) => {
    const trimmedStart = line.trimStart();
    if (/^[•\-*➢▪]\s*/.test(trimmedStart)) {
      return {
        text: trimmedStart.replace(/^[•\-*➢▪]\s*/, ''),
        isBullet: true,
      };
    }
    return {
      text: line,
      isBullet: false,
    };
  });
}

/**
 * Inserts a bullet point ("• ") at the current textarea cursor position (or start of a new line).
 */
export function insertBulletAtSelection(
  text: string,
  selectionStart: number,
  selectionEnd: number
): { nextText: string; nextCursor: number } {
  const safeStart = Math.max(0, Math.min(text.length, selectionStart));
  const safeEnd = Math.max(safeStart, Math.min(text.length, selectionEnd));
  const before = text.slice(0, safeStart);
  const selected = text.slice(safeStart, safeEnd);
  const after = text.slice(safeEnd);

  // If cursor is in the middle of a non-empty line, start the bullet on a fresh line
  const needsNewline = before.length > 0 && !before.endsWith('\n') && selected.length === 0;
  const prefix = needsNewline ? '\n• ' : '• ';

  if (selected.includes('\n')) {
    const bulleted = selected
      .split('\n')
      .map((line) => (line.trim().startsWith('•') ? line : line.trim() ? `• ${line.trim()}` : line))
      .join('\n');
    const nextText = `${before}${bulleted}${after}`;
    return { nextText, nextCursor: before.length + bulleted.length };
  }

  const nextText = `${before}${prefix}${selected}${after}`;
  const nextCursor = before.length + prefix.length + selected.length;
  return { nextText, nextCursor };
}
