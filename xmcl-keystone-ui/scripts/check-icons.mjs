// Lists icon names that the installed @tabler/icons-webfont does not provide.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const css = readFileSync(createRequire(import.meta.url).resolve('@tabler/icons-webfont/dist/tabler-icons.min.css'), 'utf8')
const map = readFileSync(new URL('../src/tablerIcons.ts', import.meta.url), 'utf8')
const names = [...map.matchAll(/: "([a-z0-9-]+)"/g)].map((m) => m[1])
const missing = [...new Set(names)].filter((n) => !css.includes(`.ti-${n}:before`))
console.log(missing.length ? missing.join('\n') : 'all icon names found')
