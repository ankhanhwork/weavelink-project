'use client';
import {useRef,type ReactNode} from 'react';
import {AnalyticsFilters,type TabMemory} from './tab-filters';

export default function AnalyticsLayout({children}:{children:ReactNode}){
 const memory=useRef<TabMemory>({});
 return <AnalyticsFilters.Provider value={memory}>{children}</AnalyticsFilters.Provider>;
}
