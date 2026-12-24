import { execFileSync } from 'node:child_process';
import type { Plugin } from 'vite';
import { AXIS_VERSION, resumoAtualizacoes, type AxisRelease } from '../src/lib/axisRelease';

export function axisReleasePlugin(build: string): Plugin {
  function metadata(): AxisRelease {
    let subjects: string[] = [];
    try {
      subjects = execFileSync('git', ['log', '-250', '--format=%s', '--no-merges'], {
        encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'],
      }).split('\n');
    } catch {
      // Never invent release notes if the build environment has no repository history.
      console.warn('AXIS: histórico indisponível; comunicado ficará sem sugestão automática.');
    }
    return { version: AXIS_VERSION, build, updates: resumoAtualizacoes(subjects) };
  }
  return {
    name: 'axis-release-metadata',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/axis-release.json') return next();
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(metadata()));
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'axis-release.json', source: JSON.stringify(metadata()) });
    },
  };
}