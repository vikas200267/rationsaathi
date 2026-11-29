import assert from 'node:assert/strict';
import test from 'node:test';
import { identifyTopic, monthlyGrain, sources, topics } from '../public/guide.js';

test('PHH uses the number of listed members and rejects invalid input', () => {
  assert.equal(monthlyGrain('phh', 4), 20);
  assert.equal(monthlyGrain('phh', 1), 5);
  assert.equal(monthlyGrain('phh', 99), 495);
  for (const members of [0, -1, 1.5, 100, NaN, '4']) {
    assert.equal(monthlyGrain('phh', members), null);
  }
});

test('AAY stays fixed and unknown categories have no estimate', () => {
  assert.equal(monthlyGrain('aay', 1), 35);
  assert.equal(monthlyGrain('aay', 8), 35);
  assert.equal(monthlyGrain('unknown', 4), null);
});

test('question routing distinguishes balances, portability and amounts', () => {
  for (const [question, topic] of [
    ['How much ration is left?', 'balance'],
    ['How much ration do I get?', 'entitlement'],
    ['What should I bring to the shop?', 'visit'],
    ['Where is the nearest shop?', 'shop'],
    ['How do I apply for a new card?', 'card'],
    ['What if I get less ration?', 'grievance'],
    ['Can I collect in another state?', 'portability'],
    ['मुझे कितना राशन मिलेगा?', 'entitlement'],
    ['क्या दूसरे राज्य में राशन मिल सकता है?', 'portability'],
    ['बचा हुआ राशन कैसे देखें?', 'balance'],
    ['Who won the match?', null],
  ]) {
    assert.equal(identifyTopic(question), topic, question);
  }
});

test('each supported topic has both translations and an official source', () => {
  for (const topic of Object.values(topics)) {
    for (const lang of ['en', 'hi']) {
      for (const field of ['title', 'label', 'answer', 'next']) {
        assert.ok(topic[lang][field].length > 0);
      }
    }
    assert.ok(topic.links.length > 0);
    for (const key of topic.links) assert.match(sources[key].url, /^https:\/\//);
  }
});
