import { TODAY_ISO } from '../data/initialData';
import { AccentColor, Exam, SubjectAccent } from '../types/study';

export const ACCENT_PRESETS: { id: AccentColor; label: string; swatch: string }[] = [
  { id: 'lavender', label: 'Lavender', swatch: '#7C6EE6' },
  { id: 'blue', label: 'Blue', swatch: '#3B73B9' },
  { id: 'sage', label: 'Sage', swatch: '#347C5B' },
  { id: 'amber', label: 'Amber', swatch: '#B86E24' },
  { id: 'rose', label: 'Rose', swatch: '#C0566E' },
  { id: 'slate', label: 'Slate', swatch: '#475569' },
];

export function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getTodayDate(): Date {
  return parseLocalDate(TODAY_ISO);
}

export function getDaysRemaining(examDateIso: string): number {
  const today = getTodayDate();
  const target = parseLocalDate(examDateIso);
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatLongDate(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getExamProgress(exam: Exam) {
  const total = exam.chapters.length;
  const completed = exam.chapters.filter((c) => c.completed).length;
  const remaining = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  const remainingHours = exam.chapters
    .filter((c) => !c.completed)
    .reduce((acc, ch) => acc + ch.estimatedHours, 0);
  return { total, completed, remaining, percent, remainingHours };
}

export function getCountdownLabel(days: number): string {
  if (days < 0) return `${Math.abs(days)}d ago`;
  if (days === 0) return 'Today';
  if (days === 1) return '1 day left';
  return `${days} days left`;
}

export function getSubjectDotColor(accent: SubjectAccent): string {
  switch (accent) {
    case 'lavender':
      return 'bg-[#7C6EE6]';
    case 'blue':
      return 'bg-[#4F7CAC]';
    case 'sage':
      return 'bg-[#3D8B68]';
    case 'amber':
      return 'bg-[#C2782D]';
    case 'slate':
    default:
      return 'bg-[#64748B]';
  }
}

export function getSubjectTextColor(accent: SubjectAccent): string {
  switch (accent) {
    case 'lavender':
      return 'text-[#6759D1] dark:text-[#A499F5]';
    case 'blue':
      return 'text-[#3F6A98] dark:text-[#7DAAD8]';
    case 'sage':
      return 'text-[#2E7354] dark:text-[#6CC299]';
    case 'amber':
      return 'text-[#A6601E] dark:text-[#E29E56]';
    case 'slate':
    default:
      return 'text-[#475569] dark:text-[#94A3B8]';
  }
}

export function getSubjectBarColor(accent: SubjectAccent): string {
  switch (accent) {
    case 'lavender':
      return 'bg-[#7C6EE6]';
    case 'blue':
      return 'bg-[#4F7CAC]';
    case 'sage':
      return 'bg-[#3D8B68]';
    case 'amber':
      return 'bg-[#C2782D]';
    case 'slate':
    default:
      return 'bg-[#64748B]';
  }
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function processAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file (JPG, PNG, WebP, or GIF).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Could not process the selected image.'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export interface CoverPreset {
  id: string;
  label: string;
  value: string;
}

export const COVER_PRESETS: CoverPreset[] = [
  {
    id: 'desk',
    label: 'Study Desk',
    value: '/src/assets/images/workspace_cover_study_1796136986241.jpg',
  },
  {
    id: 'horizon',
    label: 'Warm Horizon',
    value: 'linear-gradient(135deg, #F5E6D3 0%, #E7C8B5 48%, #C9A9B8 100%)',
  },
  {
    id: 'meadow',
    label: 'Sage Mist',
    value: 'linear-gradient(135deg, #DDEAE2 0%, #B8D4C5 50%, #8FAEA8 100%)',
  },
  {
    id: 'dusk',
    label: 'Calm Dusk',
    value: 'linear-gradient(135deg, #D9E4F2 0%, #B4C8E2 50%, #899EC2 100%)',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    value: 'linear-gradient(135deg, #1E2430 0%, #2D3347 55%, #403B58 100%)',
  },
];

export function processCoverFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file (JPG, PNG, WebP, or GIF).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Could not process the selected image.'));
      img.onload = () => {
        const maxWidth = 1400;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
