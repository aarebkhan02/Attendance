const fs = require('fs');
const path = require('path');

const targetFile = path.resolve(__dirname, 'node_modules/rollup/dist/native.js');

try {
  if (fs.existsSync(targetFile)) {
    let content = fs.readFileSync(targetFile, 'utf8');
    let changed = false;

    // 1. Patch inside requireWithFriendlyError
    if (!content.includes("return require('@rollup/wasm-node/dist/native.js')")) {
      content = content.replace(
        "if (error instanceof Error && error.code === 'ERR_DLOPEN_FAILED') {\n\t\t\tthrow error;\n\t\t}",
        `if (error instanceof Error && error.code === 'ERR_DLOPEN_FAILED') {
\t\t\ttry {
\t\t\t\treturn require('@rollup/wasm-node/dist/native.js');
\t\t\t} catch (_) {}
\t\t\tthrow error;
\t\t}`
      );
      changed = true;
    }

    // 2. Patch nativeModule assignment
    if (!content.includes("let nativeModule;")) {
      content = content.replace(
        /const nativeModule = requireWithFriendlyError\([\s\S]*?\);/,
        `let nativeModule;
try {
\tnativeModule = requireWithFriendlyError(
\t\texistsSync(path.join(__dirname, localName)) ? localName : \`@rollup/rollup-\${packageBase}\`
\t);
} catch (error) {
\ttry {
\t\tnativeModule = require('@rollup/wasm-node/dist/native.js');
\t} catch (_err) {
\t\tthrow error;
\t}
}`
      );
      changed = true;
    }

    if (changed) {
      fs.writeFileSync(targetFile, content, 'utf8');
      console.log('[fix-rollup] Successfully patched Rollup with @rollup/wasm-node fallback');
    }
  }
} catch (err) {
  console.warn('[fix-rollup] Note:', err.message);
}
