import {test} from 'node:test';
import assert from 'node:assert/strict';
import {countPhrase,parsePriceMessage} from '../src/components/phrase-match.js';

test('phrases match literally, as whole words, once per appearance', () => {
  const cases = [
    ['Good boy, good  boy!', 'good boy', true, 2],
    ['Good boy', 'good boy', false, 0],
    ['this', 'hi', true, 0],
    ['oh hi!', 'hi', true, 1],
    ['cafés', 'café', true, 0],
    ['anything', '.*', true, 0],
    ['what? (yes) a/b-c', '(yes) a/b-c', true, 1],
    ['🔥🔥', '🔥', true, 2],
    ['hello', '  ', true, 0],
  ];
  for (const [message, phrase, ignoreCase, count] of cases) assert.equal(countPhrase(message, phrase, ignoreCase), count, phrase);
});

test('prices use a single delimiter and a whole positive token count', () => {
  for (const text of ['yes mistress = 5','yes mistress=5','yes mistress equals 5'])
    assert.deepEqual(parsePriceMessage(text),{phrase:'yes mistress',tokens:'5'});
  assert.equal(parsePriceMessage('yes mistress'),null);
  for (const text of ['=5','a =','a=5=10','a equals -5','a=0','a=5.2','a=5 tk','a=1e2','a=9007199254740992'])
    assert.ok(parsePriceMessage(text).error,text);
});
