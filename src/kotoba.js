import fs from 'fs';
import zlib from 'zlib';

import { parseStringPromise } from 'xml2js';

const kFilePath = './src/assets/JMdict_e.gz';

export class Kotoba {
  db;

  /**
   * @param {import('./db').Db} db
   */
  constructor(db) {
    this.db = db;
  }

  /**
   * @returns {Promise<{JMdict:{entry:JMdictEntry[]}}}>}
   */
  async #parseXml() {
    const xmlBuffer = zlib.gunzipSync(fs.readFileSync(kFilePath));
    let xmlData = xmlBuffer.toString();

    xmlData = xmlData.replace(
      /&[a-z0-9-]+;/gi,
      (m) => `[${m.replace(/&|;/g, '')}]`
    );

    try {
      const result = await parseStringPromise(xmlData);
      return result;
    } catch (error) {
      console.error('❌ Error:', error);
      this.db.close();
    }
  }

  /**
   * @param {Object} kotoba_row
   * @param {number} kotoba_row.id
   */
  async #insertKotoba({ id }) {
    await this.db.client.query(
      `INSERT INTO kotoba (id) VALUES ($1) ON CONFLICT (id) DO NOTHING`,
      [id]
    );
  }

  /**
   * @param {Object} kotoba_reading_row
   * @param {number} kotoba_reading_row.kotobaId
   * @param {string} kotoba_reading_row.expression
   * @param {boolean} kotoba_reading_row.isNoKanji
   * @param {string[]} kotoba_reading_row.restricted
   * @param {string[]} kotoba_reading_row.information
   * @param {string[]} kotoba_reading_row.priority
   */
  async #insertReading({
    kotobaId,
    expression,
    isNoKanji,
    restricted,
    information,
    priority,
  }) {
    await this.db.client.query(
      `
      INSERT INTO 
        kotoba_reading (kotoba_id, expression, is_no_kanji, restricted, information, priority) 
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (id) DO NOTHING
    `,
      [kotobaId, expression, isNoKanji, restricted, information, priority]
    );
  }

  /**
   * @param {Object} kotoba_kanji_row
   * @param {number} kotoba_kanji_row.kotobaId
   * @param {string} kotoba_kanji_row.expression
   * @param {string[]} [kotoba_kanji_row.information]
   * @param {string[]} [kotoba_kanji_row.priority]
   * @returns {Promise<number>}
   */
  async #insertKanji({ kotobaId, expression, information, priority }) {
    const result = await this.db.client.query(
      `
      INSERT INTO 
        kotoba_kanji (kotoba_id, expression, information, priority) 
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (id) DO NOTHING
        RETURNING id
      `,
      [kotobaId, expression, information, priority]
    );

    const id = result.rows[0]?.id;

    return Number(id);
  }

  /**
   * @param {Object} kotoba_kanji_related_row
   * @param {number} kotoba_kanji_related_row.kotobaKanjiId
   * @param {string} kotoba_kanji_related_row.c
   * @param {number} kotoba_kanji_related_row.kanjiId
   */
  async #insertKanjiRelated({ kotobaKanjiId, c, kanjiId }) {
    await this.db.client.query(
      `
      INSERT INTO 
        kotoba_kanji_related (kotoba_kanji_id, c, kanji_id) 
        VALUES ($1, $2, $3)
        ON CONFLICT (id) DO NOTHING
      `,
      [kotobaKanjiId, c, kanjiId]
    );
  }

  /**
   * @param {Object} kotoba_definitions_row
   * @param {number} kotoba_definitions_row.kotobaId
   * @param {string[] | null} [kotoba_definitions_row.restrictedKanji]
   * @param {string[] | null} [kotoba_definitions_row.restrictedReading]
   * @param {string[] | null} [kotoba_definitions_row.partOfSpeech]
   * @param {string[] | null} [kotoba_definitions_row.crossRefs]
   * @param {string[] | null} [kotoba_definitions_row.antonyms]
   * @param {string[] | null} [kotoba_definitions_row.fields]
   * @param {string[] | null} [kotoba_definitions_row.tags]
   * @returns {Promise<number>}
   */
  async #inserDefinitions({
    kotobaId,
    restrictedKanji,
    restrictedReading,
    partOfSpeech,
    crossRefs,
    antonyms,
    fields,
    tags,
  }) {
    const result = await this.db.client.query(
      `
      INSERT INTO 
        kotoba_definitions (kotoba_id, restricted_kanji, restricted_reading, part_of_speech, cross_refs, antonyms, fields, tags) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (id) DO NOTHING
        RETURNING id
      `,
      [
        kotobaId,
        restrictedKanji,
        restrictedReading,
        partOfSpeech,
        crossRefs,
        antonyms,
        fields,
        tags,
      ]
    );

    const id = result.rows[0]?.id;

    return Number(id);
  }

  /**
   * @param {Object} kotoba_definitions_glossary_row
   * @param {number} kotoba_definitions_glossary_row.kotobaDefinitionsId
   * @param {string} kotoba_definitions_glossary_row.value
   * @param {string | null} [kotoba_definitions_glossary_row.gType]
   */
  async #insertDefinitionsGlossary({ kotobaDefinitionsId, value, gType }) {
    await this.db.client.query(
      `
      INSERT INTO 
        kotoba_definition_glossary (kotoba_definitions_id, value, g_type) 
        VALUES ($1, $2, $3)
        ON CONFLICT (id) DO NOTHING
      `,
      [kotobaDefinitionsId, value, gType]
    );
  }

  /**
   * @param {ReadingElement[]} reading
   * @param {number} kotobaId
   */
  async #seedReading(reading, kotobaId) {
    for (const r of reading) {
      const payload = {
        kotobaId,
        expression: r.reb?.[0],
        isNoKanji: r.re_nokanji?.length > 0,
        restricted: r?.re_restr || null,
        information: r?.re_inf || null,
        priority: r?.re_pri || null,
      };

      await this.#insertReading(payload);
    }
  }

  /**
   * @param {KanjiElement[]} kanji
   * @param {number} kotobaId
   */
  async #seedKanji(kanji, kotobaId) {
    for (const k of kanji) {
      const expression = k.keb?.[0];
      const payload = {
        kotobaId,
        expression,
        information: k?.ke_inf || null,
        priority: k.ke_pri || null,
      };

      const id = await this.#insertKanji(payload);

      if (expression) {
        const relatedExpression = expression.split('');
        for (const c of relatedExpression) {
          try {
            if (/\p{Script=Han}/u.test(c)) {
              const relatedPayload = {
                kotobaKanjiId: id,
                c,
                kanjiId: c.codePointAt(0).toString(16),
              };

              await this.#insertKanjiRelated(relatedPayload);
            }
          } catch (error) {
            if (error.code === '23503') {
              console.warn(`⚠️ Skip data because foreign key error:`, c);
              continue;
            } else {
              throw error;
            }
          }
        }
      }
    }
  }

  /**
   * @param {Sense[]} definitions
   * @param {number} kotobaId
   */
  async #seedDefinitions(definitions, kotobaId) {
    for (const d of definitions) {
      const payload = {
        kotobaId,
        restrictedKanji: d?.stagk || null,
        restrictedReading: d?.stagr || null,
        partOfSpeech: d?.pos || null,
        crossRefs: d?.xref || null,
        antonyms: d?.ant || null,
        fields: d?.field || null,
        tags: d?.misc || null,
      };

      const id = await this.#inserDefinitions(payload);
      const glossary = d?.gloss;

      if (glossary) {
        for (const g of glossary) {
          if (typeof g === 'string') {
            await this.#insertDefinitionsGlossary({
              kotobaDefinitionsId: id,
              value: g,
              gType: null,
            });
          } else {
            await this.#insertDefinitionsGlossary({
              kotobaDefinitionsId: id,
              value: g._,
              gType: g?.$ || null,
            });
          }
        }
      }
    }
  }

  async seed() {
    try {
      await this.db.client.query('BEGIN');

      const data = await this.#parseXml();

      const parsed = data.JMdict.entry;

      for (const e of parsed) {
        const id = parseInt(e.ent_seq[0]);

        await this.#insertKotoba({ id });

        const kanji = e?.k_ele || [];
        const reading = e?.r_ele || [];
        const definitions = e?.sense || [];

        await this.#seedKanji(kanji, id);
        await this.#seedReading(reading, id);
        await this.#seedDefinitions(definitions, id);
      }

      await this.db.client.query('COMMIT');
      console.log(`✅ Saved ${parsed.length} entries to DB.`);
    } catch (error) {
      await this.db.client.query('ROLLBACK');
      console.error('❌ Error:', error);
    }
  }
}
