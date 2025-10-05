import { Db } from './src/db.js';
import { Kanji } from './src/kanji.js';
import { Kotoba } from './src/kotoba.js';

const db = new Db();

async function main() {
  try {
    await db.init();

    await db.createTable();

    const kanji = new Kanji(db);
    const kotoba = new Kotoba(db);

    await kanji.seed();
    await kotoba.seed();
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    db.close();
  }
}

main();
