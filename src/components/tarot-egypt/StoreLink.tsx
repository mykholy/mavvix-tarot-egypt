import type {ComponentPropsWithoutRef} from 'react';
/**
 * Critical public navigation uses a real document request. This works even
 * if an intermediary rejects or incorrectly caches Next's RSC navigation.
 * Do not intercept modified clicks or replace external destinations.
 */
export default function StoreLink(props:ComponentPropsWithoutRef<'a'>){return <a {...props}/>;}
