#!/usr/bin/env node
/**
 * Postinstall script for claude-code-langcache
 * Installs the skill to Claude Code workspace
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const SKILL_NAME = 'langcache';

function getClaudePath() {
  const home = os.homedir();
  return path.join(
    process.env.CLAUDE_HOME || path.join(home, '.claude'),
    'skills'
  );
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
      if (entry.name.endsWith('.sh') || entry.name.endsWith('.py')) {
        fs.chmodSync(destPath, 0o755);
      }
    }
  }
}

function main() {
  console.log('\n📦 Installing langcache skill for Claude Code...\n');

  try {
    const skillsPath = getClaudePath();
    const destPath = path.join(skillsPath, SKILL_NAME);
    const packageRoot = path.dirname(__dirname);
    const srcPath = path.join(packageRoot, 'skills', SKILL_NAME);

    if (!fs.existsSync(srcPath)) {
      console.log('Source skill not found, skipping');
      return;
    }

    fs.mkdirSync(skillsPath, { recursive: true });

    if (fs.existsSync(destPath)) {
      console.log(`⚠ Skill already exists at ${destPath}`);
      console.log('  To update: rm -rf ~/.claude/skills/langcache && npm install -g claude-code-langcache');
      return;
    }

    copyDir(srcPath, destPath);

    console.log(`✓ Installed to ${destPath}\n`);
    console.log('Next steps:');
    console.log('1. Set your Redis LangCache credentials:');
    console.log('   export LANGCACHE_HOST=your-instance.redis.cloud');
    console.log('   export LANGCACHE_CACHE_ID=your-cache-id');
    console.log('   export LANGCACHE_API_KEY=your-api-key');
    console.log('');
    console.log('2. The skill auto-activates when you mention "semantic caching"');
    console.log('   or invoke manually with /langcache\n');

  } catch (err) {
    console.warn(`⚠ Warning: ${err.message}`);
    console.warn('Manually copy from node_modules/claude-code-langcache/skills/');
  }
}

main();
