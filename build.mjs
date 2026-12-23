import { build } from 'esbuild'
import { cp, mkdir } from 'node:fs/promises'
await mkdir('dist', { recursive: true })
await cp('public', 'dist', { recursive: true })
await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  minify: true,
  target: ['es2020'],
  outfile: 'dist/app.js',
  format: 'iife',
  legalComments: 'eof',
})
