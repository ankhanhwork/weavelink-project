// Small stroke icons for S47 filter controls (decorative; labels carry the meaning).
const paths={
 calendar:'M3 5h14v12H3zM3 9h14M7 3v4M13 3v4',
 box:'M10 2l7 4v8l-7 4-7-4V6zM3 6l7 4 7-4M10 10v8',
 users:'M7 9a3 3 0 100-6 3 3 0 000 6zM1 17c0-3 3-5 6-5s6 2 6 5M14 9a2.5 2.5 0 100-5M15 12c2 .5 4 2 4 5',
 database:'M10 2c4 0 7 1.3 7 3s-3 3-7 3-7-1.3-7-3 3-3 7-3zM3 5v10c0 1.7 3 3 7 3s7-1.3 7-3V5M3 10c0 1.7 3 3 7 3s7-1.3 7-3',
 file:'M5 2h7l4 4v12H5zM12 2v4h4M8 10h5M8 13h5',
 clock:'M10 18a8 8 0 100-16 8 8 0 000 16zM10 6v4l3 2',
 building:'M3 18h14M5 18V3h7v15M12 8h3v10M7.5 6h2M7.5 9h2M7.5 12h2',
 chevron:'M6 8l4 4 4-4',
 info:'M10 18a8 8 0 100-16 8 8 0 000 16zM10 9v5M10 6v.5',
};
export function Icon({name}:{name:keyof typeof paths}){
 return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}
