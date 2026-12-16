/** True bila streak benar-benar naik (data tidak lengkap dianggap tidak naik, supaya tidak merayakan hal yang tidak pasti). */
export function streakIncreased(before: number | null | undefined, after: number | null | undefined): boolean {
  return typeof before === "number" && typeof after === "number" && after > before;
}
