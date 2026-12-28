// מזין אנשי קשר וקישורים: node scripts/seed.mjs [--remote] [--example]
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const args = process.argv.slice(2)
const source = args.includes('--example') ? 'directory.example.json' : 'private/directory.json'
const json = JSON.stringify(JSON.parse(readFileSync(source, 'utf8')))
const file = join(mkdtempSync(join(tmpdir(), 'klita-')), 'seed.sql')
writeFileSync(file, `INSERT OR REPLACE INTO directory (id, json) VALUES (1, '${json.replaceAll("'", "''")}');\n`)
const target = args.includes('--remote') ? '--remote' : '--local'
execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'klita', target, '--yes', '--file', file], { stdio: 'inherit' })
