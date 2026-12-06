import { redirect } from '@sveltejs/kit';

export function GET() {
  throw redirect(302, 'https://github.com/kennedy-blip/chroma-atelier/releases/download/latest/chroma-atelier-debug.apk');
}
