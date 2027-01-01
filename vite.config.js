import {defineConfig, loadEnv} from 'vite';
// GitHub Pages cannot send security headers, so the built pages carry the rules themselves.
export default defineConfig(({mode}) => {
  const url = (process.env.VITE_SUPABASE_URL || loadEnv(mode, process.cwd()).VITE_SUPABASE_URL || '').replace(/\/$/, '');
  const csp = `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' ${url} ${url.replace(/^http/, 'ws')}; base-uri 'none'; form-action 'self'`;
  return {base: './', build: {target: 'es2022', assetsInlineLimit: 0, rollupOptions: {input: {main: 'index.html', admin: 'admin/index.html'}}},
    plugins: [{name: 'security-rules', apply: 'build', transformIndexHtml: (html) => html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">\n<meta name="referrer" content="strict-origin-when-cross-origin">`)}]};
});
