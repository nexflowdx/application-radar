import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {aggregate} from './model.mjs';
const data=JSON.parse(fs.readFileSync(new URL('./snapshot.json',import.meta.url)));
test('the sample week counts jobs and freelance proposals separately',()=>{assert.equal(aggregate(data,{kind:'job',week:true}).submitted,3);assert.equal(aggregate(data,{kind:'freelance',week:true}).submitted,2)});
test('rejection does not erase earlier progress',()=>{const x=aggregate(data,{platform:'Gupy',week:true});assert.equal(x.statuses.rejected,1);assert.equal(x.ever,1);assert.equal(x.mature,1);assert.equal(x.advanced14,1);assert.equal(x.historicalMoves.length,2)});
test('demo records have unique IDs and contain no contact or web links',()=>{assert.equal(new Set(data.processes.map(p=>p.id)).size,data.processes.length);assert.equal(/https?:|@/.test(JSON.stringify(data)),false)});
