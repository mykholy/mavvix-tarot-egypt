import test from 'node:test';
import assert from 'node:assert/strict';
import {gregorianToHijri,cairoToday} from '../src/lib/tarot-egypt/lunar-calendar.mjs';
test('tabular calendar boundaries and leap-date validation',()=>{
 const today='2026-12-11';
 assert.deepEqual(gregorianToHijri('2024-03-11',today),{year:1445,month:9,day:1});
 assert.deepEqual(gregorianToHijri('2024-03-10',today),{year:1445,month:8,day:29});
 assert.deepEqual(gregorianToHijri('2024-04-10',today),{year:1445,month:10,day:1});
 assert.deepEqual(gregorianToHijri('2023-07-19',today),{year:1445,month:1,day:1});
 assert.ok(gregorianToHijri('2024-02-29',today));
 for(const bad of ['','2023-02-29','2024-02-30','2024-13-01','1899-12-31','2026-12-12','2024-3-1'])assert.equal(gregorianToHijri(bad,today),null);
 assert.equal(cairoToday(new Date('2026-12-10T23:00:00Z')),'2026-12-11');
});
