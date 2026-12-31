import tailwindcss from '@tailwindcss/postcss';
import vinext from 'vinext';
import { defineConfig } from 'vite';
const buildId = process.env.__VINEXT_SHARED_BUILD_ID;
if (buildId) process.env.__VINEXT_SHARED_RSC_COMPATIBILITY_ID = buildId;

export default defineConfig({
  css: { postcss: { plugins: [tailwindcss()] } },
  plugins: [
    {
      name: 'public-typography',
      enforce: 'post',
      renderChunk(code: string) {
        return { code: code.replace(/\u2014/g, '·'), map: null };
      },
    },
    vinext(),
  ],
});
