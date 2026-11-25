// Decorative stroke icons; adjacent labels carry the meaning.
const paths={
 entry:'M11 3h5v14h-5M2 10h10M8 6l4 4-4 4',
 eligible:'M10 18a8 8 0 100-16 8 8 0 000 16zM6 10l2.5 2.5L14 7',
 milestone:'M10 11v7M5 3h9l4 4-4 4H5zM10 2v1',
 flag:'M4 18V3c4-3 8 3 13 0v9c-5 3-9-3-13 0',
 receipt:'M4 2.5l2 1 2-1 2 1 2-1 2 1 2-1v15l-2-1-2 1-2-1-2 1-2-1-2 1zM7 7h6M7 10h6M7 13h3',
 wallet:'M16 6V3L4 5.5A2 2 0 002 7.5V15a2 2 0 002 2h13V6H4M17 10h-4a1.5 1.5 0 000 3h4',
 bag:'M4 7h12l1 10.5H3zM7 8V5a3 3 0 016 0v3',
 userPlus:'M7.5 9a3 3 0 100-6 3 3 0 000 6zM2 17a5.5 5.5 0 0111 0M16 7v6M13 10h6',
 calendar:'M3 5h14v12H3zM3 9h14M7 3v4M13 3v4',
 box:'M10 2l7 4v8l-7 4-7-4V6zM3 6l7 4 7-4M10 10v8',
 users:'M7 9a3 3 0 100-6 3 3 0 000 6zM1 17c0-3 3-5 6-5s6 2 6 5M14 9a2.5 2.5 0 100-5M15 12c2 .5 4 2 4 5',
 database:'M10 2c4 0 7 1.3 7 3s-3 3-7 3-7-1.3-7-3 3-3 7-3zM3 5v10c0 1.7 3 3 7 3s7-1.3 7-3V5M3 10c0 1.7 3 3 7 3s7-1.3 7-3',
 file:'M5 2h7l4 4v12H5zM12 2v4h4M8 10h5M8 13h5',
 clock:'M10 18a8 8 0 100-16 8 8 0 000 16zM10 6v4l3 2',
 building:'M3 18h14M5 18V3h7v15M12 8h3v10M7.5 6h2M7.5 9h2M7.5 12h2',
 chevron:'M6 8l4 4 4-4',
 info:'M10 18a8 8 0 100-16 8 8 0 000 16zM10 9v5M10 6v.5',
 search:'M9 15a6 6 0 100-12 6 6 0 000 12zM18 18l-4.5-4.5',
 shirt:'M13.5 3L17 4.6l-1.1 3.6H14V17H6V8.2H4.1L3 4.6 6.5 3a3.5 3.5 0 007 0z',
 // KPI cards: recognized revenue, cash collected, created orders, new customers.
 trend:'M2 15l5-5 3.5 3.5L18 6M13 6h5v5',
 cash:'M2 6h16v9H2zM10 13a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM5 9v3M15 9v3',
};
export function Icon({name,size=18}:{name:keyof typeof paths;size?:number}){
 return <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}
