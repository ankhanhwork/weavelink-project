'use client';
import {useEffect} from 'react';
import {trackDesignJourney} from '../../../lib/design-journey-client';
export function CheckoutJourney({productId,designId}:{productId:string;designId:string}){
 useEffect(()=>trackDesignJourney(productId,designId,true),[productId,designId]);
 return null;
}
