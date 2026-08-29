const { run } = require('node:test');
const { spec } = require('node:test/reporters');
const path = require('node:path');

const testFiles = [
  './dist/app.controller.spec.js',
  './dist/app.service.spec.js',
  './dist/aws/aws.service.spec.js',
  './dist/auth/auth.service.spec.js',
  './dist/auth/auth.controller.spec.js',
  './dist/auth/cognito-auth.guard.spec.js',
  './dist/dictation/dictation.service.spec.js',
  './dist/dictation/dictation.controller.spec.js',
  './dist/speechmatics/speechmatics.service.spec.js',
  './dist/speechmatics/speechmatics.controller.spec.js',
  './dist/transcription/transcription.service.spec.js',
  './dist/transcription/transcription.controller.spec.js',
  './dist/transcription-job-checker.spec.js',
].map((f) => path.resolve(__dirname, f));

run({ files: testFiles })
  .compose(new spec())
  .pipe(process.stdout);
