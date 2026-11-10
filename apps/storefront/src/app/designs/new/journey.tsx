'use client';
import {useEffect} from 'react';
import {trackDesignJourney} from '../../../lib/design-journey-client';
export {currentDesignJourney} from '../../../lib/design-journey-client';
export function DesignJourney({productId,designId}:{productId:string;designId?:string}){
 useEffect(()=>trackDesignJourney(productId,designId),[productId,designId]);
 return null;
}
