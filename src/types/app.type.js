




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
