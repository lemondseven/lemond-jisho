import './types/kanji.type.js';

import fs from 'fs';
import format from 'pg-format';
import { parseStringPromise } from 'xml2js';
import zlib from 'zlib';

import { Path } from './constants/path.js';
import { DataTransformer } from './utils/data_transformer.js';

export class Kanji {
  db;

  /**
   * @param {import('./db').Db} db
   */
  constructor(db) {
    this.db = db;
  }

  /**
   * @returns {Promise<{kanjidic2:{character:KanjidicEntry[]}}>}
   */
  async #parseXml() {
    const xmlBuffer = zlib.gunzipSync(fs.readFileSync(Path.Kanji));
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
   *
   * @returns {KanjiOutput[]}
   */
  #parseJson() {
    const data = fs.readFileSync(Path.KanjiPatch, 'utf-8');

    return JSON.parse(data);
  }

  /**
   * @param {KanjiMapped[]} kanji
   */
  async #insert(kanji) {
    const q = format(
      `INSERT INTO kanji (id, character, grade, jlpt, freq, stroke_count, radical, onyomi, kunyomi, nanori, meaning) VALUES %L ON CONFLICT (id) DO NOTHING`,
      kanji
    );

    await this.db.client.query(q);
  }

  /**
   * @returns {KanjiMapped[]}
   */
  #patch() {
    const data = this.#parseJson();
    const kanji = this.#transformPatch(data);

    return kanji;
  }

  /**
   * @param {KanjidicEntry[]} kanji
   * @returns {KanjiMapped[]}
   */
  #transform(kanji) {
    const output = kanji.map((k) => {
      const id = k.codepoint[0].cp_value[0]._.toLowerCase(),
        character = k.literal[0],
        grade = k.misc[0]?.grade?.[0] ? Number(k.misc[0]?.grade?.[0]) : null,
        jlpt = k.misc[0]?.jlpt?.[0] ? Number(k.misc[0]?.jlpt?.[0]) : null,
        freq = k.misc[0]?.freq?.[0] ? Number(k.misc[0]?.freq?.[0]) : null,
        strokeCount = k.misc[0].stroke_count?.[0]
          ? Number(k.misc[0].stroke_count?.[0])
          : null;

      /** @type {number | null} */
      let radical = null;
      k.radical[0].rad_value.forEach((r) => {
        r.$.rad_type === 'classical';
        radical = Number(r._);
        return;
      });

      let onyomi = [],
        kunyomi = [],
        nanori = k.reading_meaning?.[0]?.nanori || [],
        meaning =
          k.reading_meaning?.[0].rmgroup[0].meaning?.filter(
            (m) => typeof m === 'string'
          ) || [];

      k.reading_meaning?.[0]?.rmgroup?.[0]?.reading?.forEach((rm) => {
        if (rm.$.r_type === 'ja_on') {
          onyomi.push(rm._);
        } else if (rm.$.r_type === 'ja_kun') {
          kunyomi.push(rm._);
        }
      });

      return [
        id,
        character,
        grade,
        jlpt,
        freq,
        strokeCount,
        radical,
        DataTransformer.toPgArray(onyomi),
        DataTransformer.toPgArray(kunyomi),
        DataTransformer.toPgArray(nanori),
        DataTransformer.toPgArray(meaning),
      ];
    });

    return output;
  }

  /**
   * @param {KanjiOutput[]} kanji
   * @returns {KanjiMapped[]}
   */
  #transformPatch(kanji) {
    return kanji.map((k) => {
      return [
        k.id,
        k.character,
        k.grade,
        k.jlpt,
        k.freq,
        k.stroke_count,
        k.radical,
        DataTransformer.toPgArray(k.onyomi),
        DataTransformer.toPgArray(k.kunyomi),
        DataTransformer.toPgArray(k.nanori),
        DataTransformer.toPgArray(k.meaning),
      ];
    });
  }

  async seed() {
    try {
      await this.db.client.query('BEGIN');
      const data = await this.#parseXml();
      const parsed = data.kanjidic2.character;

      const mappedData = this.#transform(parsed);
      const patch = this.#patch();

      const completeData = mappedData.concat(patch);

      await this.#insert(completeData);

      await this.db.client.query('COMMIT');
      console.log(`✅ Saved ${parsed.length} entries to DB.`);
    } catch (error) {
      await this.db.client.query('ROLLBACK');
      console.error('❌ Error:', error);
    }
  }
}
