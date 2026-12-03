const { execFileSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

test('the homepage serves the current source styles in cascade order', () => {
  execFileSync('python3', [path.join(__dirname, 'build_home_css.py'), '--check']);
});
