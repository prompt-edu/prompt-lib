import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const biomeDir = fileURLToPath(new URL('.', import.meta.url))
const biomeBin = fileURLToPath(new URL('../node_modules/.bin/biome', import.meta.url))

type BiomeFailure = { status: number; stdout: string; stderr: string }

// Runs the plugin the way a consuming project does, with nothing but the plugin enabled.
function findings(fixture: string): string[] {
  const configDir = mkdtempSync(join(tmpdir(), 'prompt-ui-grit-'))
  writeFileSync(
    join(configDir, 'biome.json'),
    JSON.stringify({
      root: true,
      plugins: [join(biomeDir, 'prompt-ui.grit')],
      linter: { enabled: true, rules: { preset: 'none' } },
    }),
  )
  let output: string
  let status = 0
  let errors = ''
  try {
    output = execFileSync(
      biomeBin,
      [
        'lint',
        `--config-path=${configDir}`,
        '--reporter=github',
        '--max-diagnostics=none',
        fixture,
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    )
  } catch (error) {
    // Biome exits non-zero when it reports errors; the findings are still on stdout.
    ;({ status, stdout: output, stderr: errors } = error as BiomeFailure)
  }
  if (output.includes('Failed to compile')) throw new Error(output)
  const annotations = output.split('\n').filter((line) => line.startsWith('::'))
  const found = annotations.flatMap((line) => {
    const match = line.match(/^::error title=plugin,.*?line=(\d+),.*?::(prompt-ui\/[a-z-]+)/)
    return match ? [`${match[1]} ${match[2]}`] : []
  })
  // Anything else, such as a parse error or a missing file, means the fixture was never checked.
  if (found.length < annotations.length || (status !== 0 && found.length === 0)) {
    throw new Error(`Biome did not check ${fixture}:\n${output}${errors}`)
  }
  return found.sort()
}

function expected(fixture: string): string[] {
  return readFileSync(fixture, 'utf8')
    .split('\n')
    .flatMap((text, index) => {
      const rules = text.match(/expect: ([^*]+?)\s*(?:\*\/\}|$)/)?.[1].split(/\s+/) ?? []
      return rules.map((rule) => `${index + 1} ${rule}`)
    })
    .sort()
}

describe('prompt-ui Biome plugin', () => {
  it('reports exactly the expected rules in bad.tsx', () => {
    const fixture = join(biomeDir, 'fixtures', 'bad.tsx')
    const want = expected(fixture)
    expect(want.length).toBeGreaterThan(0)
    expect(findings(fixture)).toEqual(want)
  })

  it('reports nothing in good.tsx', () => {
    expect(findings(join(biomeDir, 'fixtures', 'good.tsx'))).toEqual([])
  })

  it('fails when Biome cannot check a file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'prompt-ui-broken-'))
    const broken = join(dir, 'broken.tsx')
    writeFileSync(broken, 'export const Broken = () => <div><Button>\n')
    expect(() => findings(broken)).toThrow(/did not check/)
    expect(() => findings(join(dir, 'missing.tsx'))).toThrow(/did not check/)
  })
})
