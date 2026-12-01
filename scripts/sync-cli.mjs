import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const allSkillRoot = path.resolve(process.env.ALL_SKILL_HOME || path.join(os.homedir(), '.all-skill'));
const binDir = path.join(allSkillRoot, 'bin');

const cliSrc = path.join(projectRoot, 'dist-cli', 'all-skill-cli.mjs');
const cmdSrc = path.join(projectRoot, 'bin', 'all-skill.cmd');
const installerSrc = path.join(projectRoot, 'resources', 'skill-manager-installer');

if (!fs.existsSync(cliSrc) || !fs.existsSync(cmdSrc)) {
  throw new Error('缺少构建产物，请先运行 pnpm build:cli');
}

fs.mkdirSync(binDir, { recursive: true });
const cliDst = path.join(binDir, 'all-skill-cli.mjs');
const cmdDst = path.join(binDir, 'all-skill.cmd');
fs.copyFileSync(cliSrc, cliDst);
fs.copyFileSync(cmdSrc, cmdDst);

let installerUpdated = false;
const installerDstMd = path.join(allSkillRoot, 'skills', 'skill-manager-installer', 'SKILL.md');
const installerSrcMd = path.join(installerSrc, 'SKILL.md');
if (fs.existsSync(installerSrcMd)) {
  const changed =
    !fs.existsSync(installerDstMd) ||
    !fs.readFileSync(installerSrcMd).equals(fs.readFileSync(installerDstMd));
  if (changed) {
    execFileSync(process.execPath, ['--no-warnings', cliDst, 'upsert', '--dir', installerSrc], {
      stdio: 'inherit',
    });
    installerUpdated = true;
  }
}

console.log(JSON.stringify({ ok: true, binDir, installerUpdated }));
