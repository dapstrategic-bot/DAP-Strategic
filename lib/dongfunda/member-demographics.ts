export const genderOptions = {
  woman: 'หญิง',
  man: 'ชาย',
  other: 'เพศอื่น ๆ',
} as const;

export const ageRangeOptions = {
  'under-18': 'ต่ำกว่า 18 ปี',
  '18-24': '18–24 ปี',
  '25-34': '25–34 ปี',
  '35-44': '35–44 ปี',
  '45-54': '45–54 ปี',
  '55-64': '55–64 ปี',
  '65-plus': '65 ปีขึ้นไป',
} as const;

export const unspecifiedDemographic = 'ไม่ระบุ';

export function demographicLabel(options: Record<string, string>, value: string | null) {
  return value && Object.hasOwn(options, value) ? options[value] : unspecifiedDemographic;
}
