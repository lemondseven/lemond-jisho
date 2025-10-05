import fs from 'fs';
import zlib from 'zlib';

import { parseStringPromise } from 'xml2js';

const kFilePath = './src/assets/kanjidic2.xml.gz';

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
   * @param {Object} kanji_row
   * @param {number} kanji_row.id
   * @param {string} kanji_row.character
   * @param {number | null} [kanji_row.grade]
   * @param {number | null} [kanji_row.jlpt]
   * @param {number | null} [kanji_row.freq]
   * @param {number | null} [kanji_row.stroke_count]
   * @param {number} kanji_row.radical
   * @param {string[]} kanji_row.onyomi
   * @param {string[]} kanji_row.kunyomi
   * @param {string[]} kanji_row.nanori
   * @param {string[]} kanji_row.meaning
   */
  async #insert({
    id,
    character,
    grade,
    jlpt,
    freq,
    stroke_count,
    radical,
    onyomi,
    kunyomi,
    nanori,
    meaning,
  }) {
    await this.db.client.query(
      `
      INSERT INTO 
        kanji (id, character, grade, jlpt, freq, stroke_count, radical, onyomi, kunyomi, nanori, meaning) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) 
        ON CONFLICT (id) DO NOTHING
    `,
      [
        id,
        character,
        grade,
        jlpt,
        freq,
        stroke_count,
        radical,
        onyomi,
        kunyomi,
        nanori,
        meaning,
      ]
    );
  }

  /**
   * @param {KanjidicEntry} k
   */
  #transform(k) {
    let radical = null;
    k.radical[0].rad_value.forEach((r) => {
      r.$.rad_type === 'classical';
      radical = Number(r._);
      return;
    });

    let onyomi = [];
    let kunyomi = [];

    k.reading_meaning?.[0]?.rmgroup?.[0]?.reading?.forEach((rm) => {
      if (rm.$.r_type === 'ja_on') {
        onyomi.push(rm._);
      } else if (rm.$.r_type === 'ja_kun') {
        kunyomi.push(rm._);
      }
    });

    return {
      id: k.codepoint[0].cp_value[0]._,
      character: k.literal[0],
      grade: k.misc[0]?.grade?.[0] ? Number(k.misc[0]?.grade?.[0]) : null,
      jlpt: k.misc[0]?.jlpt?.[0] ? Number(k.misc[0]?.jlpt?.[0]) : null,
      freq: k.misc[0]?.freq?.[0] ? Number(k.misc[0]?.freq?.[0]) : null,
      stroke_count: k.misc[0].stroke_count?.[0]
        ? Number(k.misc[0].stroke_count?.[0])
        : null,
      radical,
      onyomi,
      kunyomi,
      nanori: k.reading_meaning?.[0]?.nanori || [],
      meaning:
        k.reading_meaning?.[0].rmgroup[0].meaning?.filter(
          (m) => typeof m === 'string'
        ) || [],
    };
  }

  async seed() {
    try {
      await this.db.client.query('BEGIN');
      const data = await this.#parseXml();

      const parsed = data.kanjidic2.character;

      for (const k of parsed) {
        const payload = this.#transform(k);
        await this.#insert(payload);
      }
      await this.db.client.query('COMMIT');
      console.log(`✅ Saved ${parsed.length} entries to DB.`);
    } catch (error) {
      await this.db.client.query('ROLLBACK');
      console.error('❌ Error:', error);
    }
  }
}
