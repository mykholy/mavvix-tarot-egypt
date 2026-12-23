import {brandIconResponse} from '@/lib/tarot-egypt/brand-icon';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export function GET(){return brandIconResponse('ico');}
