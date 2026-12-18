export const PDF_MAX_BYTES = 25 * 1024 * 1024; // 25 MB per file
export const PDF_MAX_MERGE_FILES = 12;
export const PDF_MAX_IMAGE_FILES = 30;

export type PdfToolId =
  | 'merge'
  | 'split'
  | 'organize'
  | 'rotate'
  | 'images'
  | 'pdfjpg'
  | 'annotate'
  | 'extract'
  | 'compress';

export const PDF_TOOLS: {
  id: PdfToolId;
  title: string;
  description: string;
  accept: string;
  multiple: boolean;
}[] = [
  {
    id: 'merge',
    title: 'Merge PDF',
    description: 'Combine multiple PDFs into one file.',
    accept: 'application/pdf',
    multiple: true,
  },
  {
    id: 'split',
    title: 'Split PDF',
    description: 'Split by page ranges or extract selected pages.',
    accept: 'application/pdf',
    multiple: false,
  },
  {
    id: 'organize',
    title: 'Organize PDF',
    description: 'Reorder or remove pages, then download.',
    accept: 'application/pdf',
    multiple: false,
  },
  {
    id: 'rotate',
    title: 'Rotate PDF',
    description: 'Rotate all pages by 90°, 180°, or 270°.',
    accept: 'application/pdf',
    multiple: false,
  },
  {
    id: 'images',
    title: 'JPG to PDF',
    description: 'Turn images into a single PDF.',
    accept: 'image/jpeg,image/png,image/webp,image/jpg',
    multiple: true,
  },
  {
    id: 'pdfjpg',
    title: 'PDF to JPG',
    description: 'Export every page as JPG or PNG (free, on-device).',
    accept: 'application/pdf',
    multiple: false,
  },
  {
    id: 'annotate',
    title: 'Annotate PDF',
    description: 'Add a text label and optional page numbers.',
    accept: 'application/pdf',
    multiple: false,
  },
  {
    id: 'extract',
    title: 'Extract images',
    description: 'Pull embedded figures from a PDF into JPG files.',
    accept: 'application/pdf',
    multiple: false,
  },
  {
    id: 'compress',
    title: 'Compress PDF',
    description: 'Re-save with lighter packaging (basic, free).',
    accept: 'application/pdf',
    multiple: false,
  },
];
