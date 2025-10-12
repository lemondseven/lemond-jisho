/**
 * @typedef {Object} CodepointValue
 * @property {string} _
 * @property {{ cp_type: "ucs" | "jis208" | "jis212" | "jis213" }} $
 */

/**
 * @typedef {Object} RadicalValue
 * @property {string} _
 * @property {{ rad_type: "classical" | "nelson_c" }} $
 */

/**
 * @typedef {Object} KanjidicMisc
 * @property {string[]} [grade]
 * @property {string[]} [stroke_count]
 * @property {string[]} [freq]
 * @property {string[]} [jlpt]
 */

/**
 * @typedef {Object} DictionaryReference
 * @property {string} _
 * @property {{
 *   dr_type: string,
 *   m_vol?: string,
 *   m_page?: string
 * }} $
 */

/**
 * @typedef {Object} QueryCode
 * @property {string} _
 * @property {{ qc_type: string }} $
 */

/**
 * @typedef {Object} ReadingObject
 * @property {string} _
 * @property {{
 *   r_type:
 *     | "ja_on"
 *     | "ja_kun"
 *     | "pinyin"
 *     | "korean_r"
 *     | "korean_h"
 *     | "vietnam"
 * }} $
 */

/**
 * @typedef {Object} KanjidicEntry
 * @property {string[]} literal
 * @property {{ cp_value: CodepointValue[] }[]} codepoint
 * @property {{ rad_value: RadicalValue[] }[]} [radical]
 * @property {KanjidicMisc[]} [misc]
 * @property {{ dic_ref: DictionaryReference[] }[]} [dic_number]
 * @property {{ q_code: QueryCode[] }[]} [query_code]
 * @property {ReadingMeaning[]} [reading_meaning]
 */

/**
 * @typedef {Object} KanjiOutput
 * @property {string} id
 * @property {string} character
 * @property {number|null} grade
 * @property {number|null} jlpt
 * @property {number|null} freq
 * @property {number|null} stroke_count
 * @property {number|null} radical
 * @property {string|null} onyomi
 * @property {string|null} kunyomi
 * @property {string|null} nanori
 * @property {string|null} meaning
 */

/**
 * @typedef {[string, string, number|null, number|null, number|null, number|null, number|null, string|null, string|null, string|null, string|null]} KanjiMapped The data will be like this:
 *  ```js
 * [id, character, grade, jlpt, freq, stroke_count, radical, onyomi, kunyomi, nanori, meaning]
 * ```
 */
