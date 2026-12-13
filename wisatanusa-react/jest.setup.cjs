const { TextDecoder, TextEncoder } = require('node:util');
require('@testing-library/jest-dom');

if (!global.TextEncoder) {
  global.TextEncoder = TextEncoder;
}
if (!global.TextDecoder) {
  global.TextDecoder = TextDecoder;
}
const { TextEncoder, TextDecoder } = require('node:util');

globalThis.TextEncoder = TextEncoder;
globalThis.TextDecoder = TextDecoder;
