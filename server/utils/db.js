const fs = require('fs/promises');
const path = require('path');
const DATA = path.join(__dirname, '..', 'data');

// Single-process write queue: every mutation runs one at a time.
let queue = Promise.resolve();
function lock(fn) {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}
async function read(name) {
  return JSON.parse(await fs.readFile(path.join(DATA, name + '.json'), 'utf8'));
}
async function write(name, data) {
  const file = path.join(DATA, name + '.json');
  await fs.writeFile(file + '.tmp', JSON.stringify(data, null, 2));
  await fs.rename(file + '.tmp', file);
}
module.exports = { read, write, lock, DATA };
