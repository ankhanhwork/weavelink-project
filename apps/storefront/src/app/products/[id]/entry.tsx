'use client';
import {useEffect} from 'react';
import {trackProductEntry} from '../../../lib/product-entry-client';

export function ProductEntry({productId}:{productId:string}){
 useEffect(()=>trackProductEntry(productId),[productId]);
 return null;
}
