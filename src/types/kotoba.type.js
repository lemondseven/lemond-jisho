/**
 * @typedef {Object} KanjiElement
 * @property {string[]} keb
 * @property {string[]} [ke_inf]
 * @property {string[]} [ke_pri]
 */

/**
 * @typedef {Object} ReadingElement
 * @property {string[]} reb
 * @property {string[]} [re_nokanji]
 * @property {string[]} [re_restr]
 * @property {string[]} [re_inf]
 * @property {string[]} [re_pri]
 */

/**
 * @typedef {Object} Sense
 * @property {string[]} [stagk]
 * @property {string[]} [stagr]
 * @property {string[]} [pos]
 * @property {string[]} [xref]
 * @property {string[]} [ant]
 * @property {string[]} [field]
 * @property {string[]} [misc]
 * @property {string[]} [s_inf]
 * @property {(string|GlossObject)[]} gloss
 */

/**
 * @typedef {Object} GlossObject
 * @property {string} _
 * @property {{ g_type?: "expl" | "lit" | "fig", lang?: string, g_gend?: string }} [$]
 */

/**
 * @typedef {Object} JMdictEntry
 * @property {string[]} ent_seq
 * @property {KanjiElement[]} [k_ele]
 * @property {ReadingElement[]} r_ele
 * @property {Sense[]} sense
 */
