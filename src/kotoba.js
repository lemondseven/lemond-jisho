import './types/app.type.js';
import './types/kotoba.type.js';

import fs from 'fs';
import format from 'pg-format';
import { parseStringPromise } from 'xml2js';
import zlib from 'zlib';

import { Path } from './constants/path.js';
import { DataTransformer } from './utils/data_transformer.js';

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
    const xmlBuffer = zlib.gunzipSync(fs.readFileSync(Path.Kotoba));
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

  #transformKanji(kanji = [], kotobaId) {
    const tempKanji = [];
    for (const [i, k] of kanji.entries()) {
      let id = kotobaId;
      const ix = (i % 10) + Math.floor(i / 10) * 10 - 10;
      if (i + 1 > 9) {
        id =
          id.toString().slice(0, -1) +
          String.fromCharCode(((ix + 1) % 10) + 'a'.charCodeAt(0));
      } else {
        id += i + 1;
      }

      const expression = k.keb?.[0];
      const information = k?.ke_inf
        ? DataTransformer.toPgArray(k?.ke_inf)
        : null;
      const priority = k?.ke_pri ? DataTransformer.toPgArray(k?.ke_pri) : null;

      tempKanji.push([id, kotobaId, expression, information, priority]);

      if (expression) {
        const splittedKanji = expression.split('');

        const r = splittedKanji.reduce((arr, s) => {
          if (/\p{Script=Han}/u.test(s)) {
            const kanjiId = s.codePointAt(0).toString(16);
            arr.push([id, s, kanjiId]);
          }

          return arr;
        }, []);
        if (r.length > 0) {
          kanjiRelated.push(r);
        }
      }
    }

    return tempKanji;
  }

  /**
   * @param {JMdictEntry[]} kotoba
   */
  #transformKotoba(kotoba) {
    /** @type {number[][]} */
    const id = [],
      kanji = [],
      kanjiRelated = [],
      reading = [],
      definitions = [],
      definitionsGlossary = [];

    for (const ko of kotoba) {
      const kotobaId = parseInt(ko.ent_seq[0]);
      id.push([kotobaId]);

      // #region kanji
      const tempKanji = this.#transformKanji(ko?.k_ele);
      if (tempKanji.length > 0) kanji.push(tempKanji);

      // #endregion

      // #region reading
      const tempReading = [];
      for (const [i, r] of (ko?.r_ele || []).entries()) {
        let readingId = kotobaId;
        const ix = (i % 10) + Math.floor(i / 10) * 10 - 10;
        if (i + 1 > 9) {
          readingId =
            readingId.toString().slice(0, -1) +
            String.fromCharCode(((ix + 1) % 10) + 'a'.charCodeAt(0));
        } else {
          readingId += i + 1;
        }

        const expression = r.reb?.[0],
          isNoKanji = r.re_nokanji?.length > 0,
          restricted = r?.re_restr
            ? DataTransformer.toPgArray(r?.re_restr)
            : null,
          information = r?.re_inf ? DataTransformer.toPgArray(r?.re_inf) : null,
          priority = r?.re_pri ? DataTransformer.toPgArray(r?.re_pri) : null;

        tempReading.push([
          readingId,
          kotobaId,
          expression,
          isNoKanji,
          restricted,
          information,
          priority,
        ]);
      }
      if (tempReading.length > 0) {
        reading.push(tempReading);
      }
      // #endregion

      // #region definitions
      const tempDefinitions = [];
      for (const [i, d] of (ko?.sense || []).entries()) {
        let definitionsId = kotobaId;
        const ix = (i % 10) + Math.floor(i / 10) * 10 - 10;
        if (i + 1 > 9) {
          definitionsId =
            definitionsId.toString().slice(0, -1) +
            String.fromCharCode(((ix + 1) % 10) + 'a'.charCodeAt(0));
        } else {
          definitionsId += i + 1;
        }
        const restrictedKanji = d?.stagk
            ? DataTransformer.toPgArray(d?.stagk)
            : null,
          restrictedReading = d?.stagr
            ? DataTransformer.toPgArray(d?.stagr)
            : null,
          partOfSpeech = d?.pos ? DataTransformer.toPgArray(d?.pos) : null,
          crossRefs = d?.xref ? DataTransformer.toPgArray(d?.xref) : null,
          antonyms = d?.ant ? DataTransformer.toPgArray(d?.ant) : null,
          fields = d?.field ? DataTransformer.toPgArray(d?.field) : null,
          tags = d?.misc ? DataTransformer.toPgArray(d?.misc) : null;

        tempDefinitions.push([
          definitionsId,
          kotobaId,
          restrictedKanji,
          restrictedReading,
          partOfSpeech,
          crossRefs,
          antonyms,
          fields,
          tags,
        ]);

        const glossary = d?.gloss;

        if (glossary) {
          const tempGlossary = [];
          for (const g of glossary) {
            if (typeof g === 'string') {
              tempGlossary.push([definitionsId, g, null]);
            } else {
              tempGlossary.push([definitionsId, g._, g?.$.g_type || null]);
            }
          }
          if (tempGlossary.length > 0) {
            definitionsGlossary.push(tempGlossary);
          }
        }
      }
      if (tempDefinitions.length > 0) {
        definitions.push(tempDefinitions);
      }
      // #endregion
    }

    return [id, kanji, kanjiRelated, reading, definitions, definitionsGlossary];
  }

  // #region insert
  async #insertKanji(kanji) {
    const q = format(
      `INSERT INTO kotoba_kanji (id, kotoba_id, expression, information, priority) VALUES %L ON CONFLICT (id) DO NOTHING`,
      kanji
    );

    await this.db.client.query(q);
  }

  async #insertKotoba(id) {
    const q = format(
      `INSERT INTO kotoba (id) VALUES %L ON CONFLICT (id) DO NOTHING`,
      id
    );

    await this.db.client.query(q);
  }

  async #insertKanjiRelated(relatedKanji) {
    const q = format(
      `INSERT INTO kotoba_kanji_related (kotoba_kanji_id, c, kanji_id) VALUES %L ON CONFLICT (id) DO NOTHING`,
      relatedKanji
    );

    await this.db.client.query(q);
  }

  async #insertReading(reading) {
    const q = format(
      `INSERT INTO kotoba_reading (id, kotoba_id, expression, is_no_kanji, restricted, information, priority) VALUES %L ON CONFLICT (id) DO NOTHING`,
      reading
    );

    await this.db.client.query(q);
  }

  async #insertDefinitions(definitions) {
    const q = format(
      `INSERT INTO kotoba_definitions (id, kotoba_id, restricted_kanji, restricted_reading, part_of_speech, cross_refs, antonyms, fields, tags) VALUES %L ON CONFLICT (id) DO NOTHING`,
      definitions
    );

    await this.db.client.query(q);
  }

  async #insertDefinitionsGlossary(definitionsGlossary) {
    const q = format(
      `INSERT INTO kotoba_definition_glossary (kotoba_definitions_id, value, g_type) VALUES %L ON CONFLICT (id) DO NOTHING`,
      definitionsGlossary
    );

    await this.db.client.query(q);
  }
  // #endregion

  async seed() {
    try {
      await this.db.client.query('BEGIN');

      const data = await this.#parseXml();
      const parsed = data.JMdict.entry;

      const [
        id,
        kanji,
        kanjiRelated,
        reading,
        definitions,
        definitionsGlossary,
      ] = this.#transformKotoba(parsed);

      console.log([
        id.slice(0,5),
        kanji.slice(0,5),
        kanjiRelated.slice(0,5),
        reading.slice(0,5),
        definitions.slice(0,5),
        definitionsGlossary.slice(0,5),
      ]);

      // await this.#insertKotoba(id);
      // await this.#insertKanji(kanji.flat());
      // await this.#insertKanjiRelated(kanjiRelated.flat());
      // await this.#insertReading(reading.flat());
      // await this.#insertDefinitions(definitions.flat());
      // await this.#insertDefinitionsGlossary(definitionsGlossary.flat());

      await this.db.client.query('COMMIT');
      console.log(`✅ Saved ${parsed.length} entries to DB.`);
    } catch (error) {
      await this.db.client.query('ROLLBACK');
      console.error('❌ Error:', error);
    }
  }
}
