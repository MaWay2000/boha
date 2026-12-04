import test from 'node:test';
import assert from 'node:assert/strict';
import {displayTimingBins} from './research-switch-chart.mjs';

test('places recorded completion-minus-start intervals on the start-minus-completion axis', () => {
  const source = Array(116).fill(0);
  source[115] = 3; // Start 1.5 seconds before completion.
  source[102] = 7;  // Start 0.2 seconds before completion.
  source[100] = 11; // Same recorded time.
  source[0] = 13;   // Start 10 seconds after completion.
  const result = displayTimingBins(source);
  assert.deepEqual([result[0], result[13], result[15], result[115]], [3, 7, 11, 13]);
  assert.equal(source[0], 13);
});
