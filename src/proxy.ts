import {NextRequest,NextResponse} from 'next/server';

// Set from the matched URL, never trust an incoming locale header.
export function proxy(request:NextRequest){
 const headers=new Headers(request.headers);
 headers.set('x-tarot-document-locale',request.nextUrl.pathname.split('/')[1]==='en'?'en':'ar');
 return NextResponse.next({request:{headers}});
}
export const config={matcher:['/ar/:path*','/en/:path*']};
