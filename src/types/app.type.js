/**
 * @typedef {Object} GlossObject
 * @property {string} _ - arti/terjemahan
 * @property {{ g_type?: "expl" | "lit" | "fig", lang?: string, g_gend?: string }} [$]
 */

/**
 * @typedef {Object} Sense
 * @property {string[]} [stagk] - restrict sense ke kanji tertentu
 * @property {string[]} [stagr] - restrict sense ke reading tertentu
 * @property {string[]} [pos] - part of speech
 * @property {string[]} [xref] - cross-references
 * @property {string[]} [ant] - antonyms
 * @property {string[]} [field] - field/domain of usage (medicine, law, etc)
 * @property {string[]} [misc] - misc tags (fam, uk, etc)
 * @property {string[]} [s_inf] - usage notes
 * @property {(string|GlossObject)[]} gloss - list of glosses
 */

/**
 * @typedef {Object} KanjiElement
 * @property {string[]} keb - kanji expression(s)
 * @property {string[]} [ke_inf] - extra info (ateji, gikun, etc)
 * @property {string[]} [ke_pri] - priority tags
 */

/**
 * @typedef {Object} ReadingElement
 * @property {string[]} reb - kana reading(s)
 * @property {string[]} [re_nokanji] - usually kana words
 * @property {string[]} [re_restr] - restricted to certain kanji
 * @property {string[]} [re_inf] - extra info for reading
 * @property {string[]} [re_pri] - priority tags
 */

/**
 * @typedef {Object} JMdictEntry
 * @property {string[]} ent_seq - unique entry ID
 * @property {KanjiElement[]} [k_ele] - kanji elements (optional)
 * @property {ReadingElement[]} r_ele - reading elements
 * @property {Sense[]} sense - list of senses
 */

/**
 * @typedef {Object} CodepointValue
 * @property {string} _ - hex codepoint (contoh: "98df")
 * @property {{ cp_type: "ucs" | "jis208" | "jis212" | "jis213" }} $ - tipe codepoint
 */

/**
 * @typedef {Object} RadicalValue
 * @property {string} _ - nomor radikal (contoh: "184")
 * @property {{ rad_type: "classical" | "nelson_c" }} $ - tipe radikal
 */

/**
 * @typedef {Object} DictionaryReference
 * @property {string} _ - reference number atau code
 * @property {{
 *   dr_type: string,
 *   m_vol?: string,
 *   m_page?: string
 * }} $ - tipe kamus (misal: nelson_c, halpern_njecd, heisig, dll)
 */

/**
 * @typedef {Object} QueryCode
 * @property {string} _ - code value (misal: "2-2-7" untuk SKIP)
 * @property {{ qc_type: string }} $ - tipe kode (skip, four_corner, deroo, dll)
 */

/**
 * @typedef {Object} ReadingObject
 * @property {string} _ - bacaan kanji (misal: "ショク", "た.べる")
 * @property {{
 *   r_type:
 *     | "ja_on"
 *     | "ja_kun"
 *     | "pinyin"
 *     | "korean_r"
 *     | "korean_h"
 *     | "vietnam"
 * }} $ - tipe bacaan
 */

/**
 * @typedef {string | { _: string, $: { m_lang: string } }} MeaningObject
 * - arti dalam bahasa tertentu; bisa string polos (EN) atau object dengan atribut bahasa
 */

/**
 * @typedef {Object} ReadingMeaningGroup
 * @property {ReadingObject[]} reading - daftar bacaan (onyomi, kunyomi, pinyin, dll)
 * @property {MeaningObject[]} meaning - daftar arti
 */

/**
 * @typedef {Object} ReadingMeaning
 * @property {ReadingMeaningGroup[]} rmgroup - grup bacaan dan arti
 * @property {string[]} [nanori] - bacaan nama (nama orang, tempat)
 */

/**
 * @typedef {Object} KanjidicMisc
 * @property {string[]} [grade] - tingkat sekolah (1–8)
 * @property {string[]} [stroke_count] - jumlah goresan
 * @property {string[]} [freq] - ranking frekuensi
 * @property {string[]} [jlpt] - level JLPT (1–5)
 */

/**
 * @typedef {Object} KanjidicEntry
 * @property {string[]} literal - karakter kanji itu sendiri
 * @property {{ cp_value: CodepointValue[] }[]} codepoint - daftar codepoint (Unicode/JIS)
 * @property {{ rad_value: RadicalValue[] }[]} [radical] - informasi radikal
 * @property {KanjidicMisc[]} [misc] - metadata umum
 * @property {{ dic_ref: DictionaryReference[] }[]} [dic_number] - referensi kamus lain
 * @property {{ q_code: QueryCode[] }[]} [query_code] - kode pencarian (SKIP, four_corner, dll)
 * @property {ReadingMeaning[]} [reading_meaning] - bacaan, arti, dan nanori
 */
