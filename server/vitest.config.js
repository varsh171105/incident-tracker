import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.js'],
    // Each test file starts its own in-memory MongoDB; running files one at a
    // time keeps memory use low and output easy to read.
    fileParallelism: false,
    hookTimeout: 120_000, // first run may download the MongoDB binary
  },
});
