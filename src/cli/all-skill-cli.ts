import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { SkillManager } from '../core/sync-engine';
import type { SkillInput } from '../core/types';
const strings = ['dir', 'json', 'title-zh', 'summary-zh', 'source-id', 'source-label', 'source-url', 'tags', 'dep-note', 'user-note', 'assign', 'name'];
function main() {
    const [command, ...argv] = process.argv.slice(2);
    if (!command || command === '--help') {
        console.log('all-skill upsert --dir <path> [--json <JSON|file>] [--assign <agents>]\nall-skill clean-scatter --name <id> | --all\nall-skill list | sources | agents [--json]');
        return;
    }
    // List commands use --json as a switch; upsert accepts a JSON value or file.
    const options: Record<string, {
        type: 'string' | 'boolean';
    }> = Object.fromEntries(strings.map(k => [k, { type: k === 'json' && command !== 'upsert' ? 'boolean' : 'string' }]));
    options.all = { type: 'boolean' };
    const { values: v } = parseArgs({ args: argv, options, strict: true });
    const manager = new SkillManager();
    try {
        if (command === 'upsert') {
            if (typeof v.dir !== 'string')
                throw new Error('需要 --dir');
            let input: SkillInput = {};
            if (typeof v.json === 'string') {
                const raw = fs.existsSync(v.json) ? fs.readFileSync(path.resolve(v.json), 'utf8') : v.json;
                const parsed = JSON.parse(raw);
                if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object')
                    throw new Error('JSON 必须是对象');
                input = parsed;
            }
            for (const key of ['title-zh', 'summary-zh', 'source-id', 'source-label', 'source-url', 'dep-note', 'user-note'])
                if (typeof v[key] === 'string')
                    (input as Record<string, unknown>)[key.replaceAll('-', '_')] = v[key];
            if (typeof v.tags === 'string')
                input.tags = v.tags.split(',').map(s => s.trim()).filter(Boolean);
            const agents = typeof v.assign === 'string' ? v.assign.split(',').map(s => s.trim()).filter(Boolean) : [];
            for (const id of agents)
                manager.target(path.basename(path.resolve(v.dir)), id);
            const skill = manager.upsertSkillFromDir(v.dir, { ...input, assignAgents: agents });
            console.log(JSON.stringify({ ok: true, skill }));
        }
        else if (command === 'clean-scatter') {
            if (v.name && v.all)
                throw new Error('--name 与 --all 只能选择一个');
            manager.cleanScatter(typeof v.name === 'string' ? v.name : undefined);
            console.log(JSON.stringify({ ok: true }));
        }
        else if (command === 'list' || command === 'sources' || command === 'agents') {
            const rows = command === 'list' ? manager.skills() : command === 'sources' ? manager.sources() : manager.agents();
            if (v.json)
                console.log(JSON.stringify(rows));
            else
                console.table(rows);
        }
        else
            throw new Error('未知命令：' + command);
    }
    finally {
        manager.close();
    }
}
try {
    main();
}
catch (e) {
    console.error(JSON.stringify({ ok: false, error: e instanceof Error ? e.message : String(e) }));
    process.exitCode = 1;
}
