import adapterVercel from '@sveltejs/adapter-vercel';
import adapterStatic from '@sveltejs/adapter-static';

const isCapacitor = process.env.BUILD_TARGET === 'capacitor';

export default {
  kit: {
    files: { assets: 'public' },
    adapter: isCapacitor
      ? adapterStatic({ pages: 'build', assets: 'build', fallback: 'index.html', precompress: false })
      : adapterVercel(),
    alias: { $lib: 'src/lib' }
  }
};
