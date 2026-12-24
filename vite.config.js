import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Écrit dist/sw.js avec la liste exacte des fichiers et une version calculée sur leur contenu :
// chaque nouveau build met donc à jour les téléphones tout seul.
const offline = () => {
  let out;
  return {
    name: 'offline', apply: 'build',
    configResolved(c) { out = c.build.outDir; },
    closeBundle() {
      const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
        .map(f => join(f.parentPath, f.name).slice(join(out, '/').length)).filter(f => f !== 'sw.js' && !f.endsWith('.DS_Store')).sort();
      const code = readFileSync('src/sw.js', 'utf8'), hash = createHash('sha256').update(code);
      files.forEach(f => hash.update(f).update(readFileSync(join(out, f))));
      writeFileSync(join(out, 'sw.js'), code.replace('__VERSION__', hash.digest('hex').slice(0, 10)).replace('[/* __FILES__ */]', JSON.stringify(['./', ...files])));
    },
  };
};

// base relative : l'app marche à la racine d'un domaine comme dans un sous-dossier
export default defineConfig({ base: './', plugins: [react(), offline()] });
