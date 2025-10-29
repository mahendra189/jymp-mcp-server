#!/usr/bin/env node

import('../dist/index.js').catch((err) => {
  console.error('Failed to start JYMP MCP Server:', err);
  process.exit(1);
});
