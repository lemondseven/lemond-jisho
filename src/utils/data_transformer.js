export class DataTransformer {
  /**
   *
   * @param {(string | number | boolean)[]} arr
   * @returns {string | null}
   */
  static toPgArray(arr) {
    if (!Array.isArray(arr)) return arr ?? null;
    return `{${arr.map((v) => v.replace(/"/g, '\\"')).join(',')}}`;
  }
}
