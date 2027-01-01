import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'
import { test } from 'node:test'

for (const starter of ['carbon-multi-page', 'skeleton-multi-page']) {
  test(`${starter} displays @ in directive labels only`, async (t) => {
    const root = path.join(import.meta.dirname, starter)
    const require = createRequire(path.join(root, 'package.json'))
    const { createServer } = require('vite')
    const { svelte } = require('@sveltejs/vite-plugin-svelte')
    const server = await createServer({
      root,
      configFile: false,
      logLevel: 'silent',
      server: { middlewareMode: true },
      resolve: { alias: { '../_schema.graphqls?raw': path.join(import.meta.dirname, 'test-schema.graphql?raw') } },
      plugins: [
        svelte({ configFile: false }),
        {
          name: 'directive-test-variables',
          load(id) {
            if (id.endsWith('/src/lib/variables.ts')) {
              return `
                export const getSiteRoot = () => '/docs'
                export const getOrDefault = () => [{ name: 'TestDirective', args: ['*'] }]
              `
            }
          },
        },
      ],
    })
    t.after(() => server.close())

    const { createModelContent, getDirectiveByName } = await server.ssrLoadModule('/src/lib/model.ts')
    const menu = createModelContent().find((item) => item.title === 'Directives')
    assert.equal(menu.children[0].title, '@TestDirective')
    assert.equal(menu.children[0].href, '/docs/directives/TestDirective')
    assert.equal(getDirectiveByName('TestDirective').name, 'TestDirective')
  })
}
