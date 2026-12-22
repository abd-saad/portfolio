import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';

const dependency = createRequire(import.meta.url);

// Transpile one source file in isolation and evaluate it with explicit boundary
// mocks, so tests never touch a live database, Storage bucket or email provider.
// Each call returns a fresh module instance (module-level state is not shared).
export function load(file, mocks = {}) {
  const source = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const loaded = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(
    id => id === 'server-only' ? {} : Object.hasOwn(mocks, id) ? mocks[id] : dependency(id),
    loaded, loaded.exports,
  );
  return loaded.exports;
}
