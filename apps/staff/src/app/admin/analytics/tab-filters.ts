import {createContext} from 'react';

export type TabFilters={draft:Record<string,string>;query:string;path:string};
export type TabMemory={overview?:TabFilters;journey?:TabFilters;chat?:string};
export const AnalyticsFilters=createContext<{current:TabMemory}>({current:{}});
