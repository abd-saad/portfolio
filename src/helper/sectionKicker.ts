/** The small label above a homepage section title, e.g. "03 / Projects". */
export function sectionKicker(index: number | undefined, label: string): string {
  return index === undefined ? label : `${String(index).padStart(2, '0')} / ${label}`;
}
