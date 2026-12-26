import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { catalog } from '../src/catalog.mjs'

export async function prepare(out) {
  await mkdir(join(out, 'src'), { recursive: true })
  for (const file of ['search.mjs', 'filter.mjs', 'lexicon.mjs']) {
    await copyFile(new URL('../src/' + file, import.meta.url), join(out, 'src', file))
  }
  const csv = await readFile(new URL('../data/demo.csv', import.meta.url), 'utf8')
  const rows = catalog(csv)
  await writeFile(join(out, 'demo.csv'), csv)
  await writeFile(join(out, 'catalog.mjs'), 'export default ' + JSON.stringify(rows))
}
