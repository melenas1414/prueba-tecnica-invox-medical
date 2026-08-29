const { run } = require('node:test');
const { spec } = require('node:test/reporters');
const path = require('node:path');

const testFiles = [
  './dist_test/utils/cognito.spec.js',
  './dist_test/utils/fetchWithAuth.spec.js',
].map((f) => path.resolve(__dirname, f));

run({ files: testFiles })
  .compose(new spec())
  .pipe(process.stdout);
