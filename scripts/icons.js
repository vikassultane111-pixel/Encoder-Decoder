'use strict';
const paths={
 users:'M15 21v-2q0-4-4-4H6q-4 0-4 4v2 M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 3.5q6 3.5 0 7 M18 15q4 1 4 5',
 qr:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h3v3h-3z M21 14v3m-7 4h3m4-1v1',
 chain:'M9 14l-5-5 5-5M4 9h10a6 6 0 0 1 0 12h-3',
 message:'M4 4h16v12H9l-5 4z M8 8h8m-8 4h5',
 layout:'M3 4h18v16H3z M3 10h18 M10 4v16',
 home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 desktop:'M4 4h16q2 0 2 2v10H2V6q0-2 2-2 M12 16v4 M8 20h8',
 phone:'M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2 M11 18h2',
 sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5',
 moon:'M21 14a9 9 0 0 1-11-11 9.4 9.4 0 1 0 11 11z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15.3 15.3L21 21',
 braces:'M9 3H7Q5 3 5 6v3q0 3-3 3 3 0 3 3v3q0 3 2 3h2 M15 3h2q2 0 2 3v3q0 3 3 3-3 0-3 3v3q0 3-2 3h-2',
 code:'M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
 time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2',
 terminal:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2 M6 9l3 3-3 3 M12 15h5',
 diff:'M12 3v18 M9 6H3v12h6 M15 6h6v12h-6 M5 12h2 M16.5 12h3 M18 10.5v3',
 link:'M10 13a4.5 4.5 0 0 0 6.5 0l4-4a4.5 4.5 0 0 0-6.5-6l-2 2 M14 11a4.5 4.5 0 0 0-6.5 0l-4 4a4.5 4.5 0 0 0 6.5 6l2-2',
 network:'M3 12h18 M12 3q-8 9 0 18 8-9 0-18 M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
 layers:'M12 3l10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 sidebar:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2 M9 3v18',
 star:'M12 2.5l3 6 6.5 1-4.8 4.7 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6-4.8-4.7 6.5-1z',
 folder:'M3 5h7l2 3h9v11H3z',
 recent:'M3 10a9 9 0 1 1 2 8 M3 4v6h6 M12 7v6l3 1',
 hash:'M10 3L6 21 M18 3l-4 18 M4 9h17 M3 15h17',
 sliders:'M3 7h5m4 0h9 M3 17h10m4 0h4 M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 down:'M6 9l6 6 6-6',next:'M9 6l6 6-6 6',
 more:'M5 12h.01M12 12h.01M19 12h.01',
 file:'M5 3h9l5 5v13H5z M14 3v5h5 M9 12h6m-6 4h4',
 plus:'M5 12h14 M12 5v14',x:'M6 6l12 12 M18 6L6 18',
 copy:'M9 9h12v12H9z M5 15H3V3h12v2',
 upload:'M3 15v5h18v-5 M12 16V3 M7 8l5-5 5 5',
 download:'M3 15v5h18v-5 M12 3v13 M7 11l5 5 5-5',
 wrap:'M3 6h18 M3 11h14a4 4 0 0 1 0 8h-4 M14 16l-3 3 3 3 M3 16h3',
 expand:'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',
 shrink:'M4 9h5V4 M15 4v5h5 M20 15h-5v5 M9 20v-5H4',
 check:'M4 12l5 5 11-11',trash:'M3 6h18 M5 6l1 15h12l1-15 M9 6V3h6v3 M10 10v7m4-7v7',
 bolt:'M14 2L4 14h7l-1 8 10-12h-7z',
 swap:'M3 8h18l-4-4 M21 16H3l4 4',
 input:'M11 4h9v16h-9 M3 12h12 M10 7l5 5-5 5',
 output:'M13 4H4v16h9 M9 12h12 M16 7l5 5-5 5',
 shield:'M12 2l8 3v7q0 6-8 10-8-4-8-10V5z M8 12l3 3 5-6',
 enter:'M20 6v9H4 M9 10l-5 5 5 5',
 clock:'M13 2l-2 6H4l5 5-2 8 6-5 6 5-2-8 5-5h-7z',
 bars:'M3 5h18 M3 12h18 M3 19h18',
 spotlight:'M6 3H3v4 M18 3h3v4 M18 21h3v-4 M3 17v4h4 M15 11a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M14 14l3 3'
};
function icon(name,size=17,filled=false){
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='more'?4:1.75}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]||paths.code}"/></svg>`
}

Object.assign(paths, {
  pin:'M15 3l6 6-2 1-4 5v4l-5-5-5-5h4l5-4zM10 14l-7 7',
  dot:'M4 10h3v3H4zM11 10h3v3h-3zM18 10h3v3h-3z',
  grid:'M4.5 3h4A1.5 1.5 0 0110 4.5v4A1.5 1.5 0 018.5 10h-4A1.5 1.5 0 013 8.5v-4A1.5 1.5 0 014.5 3zm11 0h4A1.5 1.5 0 0121 4.5v4A1.5 1.5 0 0119.5 10h-4A1.5 1.5 0 0114 8.5v-4A1.5 1.5 0 0115.5 3zm-11 11h4A1.5 1.5 0 0110 15.5v4A1.5 1.5 0 018.5 21h-4A1.5 1.5 0 013 19.5v-4A1.5 1.5 0 014.5 14zm11 0h4a1.5 1.5 0 011.5 1.5v4a1.5 1.5 0 01-1.5 1.5h-4a1.5 1.5 0 01-1.5-1.5v-4a1.5 1.5 0 011.5-1.5z',
  brackets:'M8 4H5v16h3M16 4h3v16h-3 M9 12h6',
  jwt:'M12 3v4m0 10v4M3 12h4m10 0h4M5.6 5.6l3 3m6.8 6.8 3 3M5.6 18.4l3-3m6.8-6.8 3-3 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  split:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2 M12 3v18',
  stacked:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2 M3 12h18',
  swap:'M4 8h16l-4-4 M20 16H4l4 4',
  copy:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2 M5 16q-2 0-2-2V5q0-2 2-2h9q2 0 2 2',
  bulb:'M10 3h4 M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3 M8 14h8',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 11v5m0-9v.3',
  checkCircle:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M8 12l3 3 5-6',
  clipboard:'M9 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9z',
  keyboard:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2 M6 9h.1m3 0h.1m3 0h.1m3 0h.1m3 0h.1M6 12h.1m3 0h.1m3 0h.1m3 0h.1m3 0h.1M9 15h6',
  text:'M5 7V4h14v3M12 4v16m-3 0h6',
  settings:'M9.6 3l.6-1h3.6l.8 2.6 2.2 1.2 2.6-.5 1.9 3.2-1.9 2v3l1.9 2-1.9 3.2-2.6-.5-2.2 1.2-.8 2.6h-3.6l-.8-2.6-2.2-1.2-2.6.5-1.9-3.2 1.9-2v-3l-1.9-2 1.9-3.2 2.6.5 2.2-1.2z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  tab:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2 M2 9h20 M9 4v5',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M7 3v4m10-4v4M3 11h18M7 15h2m4 0h2',
  reset:'M3 10V4m0 6h6 M3 10a9 9 0 1 1 2 8',
  regex:'M4 17h.1 M15 5v14 M9 8l12 8 M9 16l12-8',
  compare:'M7 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M22 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M4.5 8v8q0 3 3 3h4m8-3V8q0-3-3-3h-4',
  chain:'M5 6h10a5 5 0 1 1 0 10H4M8 12l-4 4 4 4',
  pencil:'M4 16L16 4q1-1 2 0l2 2q1 1 0 2L8 20l-5 1zM14 6l4 4',
  align:'M3 5h18M3 10h11M3 15h18M3 20h11',
  close:'M6 6l12 12M18 6L6 18'
});

Object.assign(paths, {
  logo:'M12 1.6 21 5v5.9c0 5.1-3.3 8.4-9 11.6-5.7-3.2-9-6.5-9-11.6V5z M10 8.6 7.2 11l2.8 2.4m4-4.8 2.8 2.4-2.8 2.4',
  prompt:'m3 5 7 7-7 7m10 0h9',
  page:'M14 2H6a2 2 0 0 0-2 2v16q0 2 2 2h12q2 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h5',
  nodes:'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M8 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M22 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M12 8v3l-5 4.5 M12 11l5 4.5',
  padlock:'M5 10h14q2 0 2 2v8q0 2-2 2H5q-2 0-2-2v-8q0-2 2-2z M7 10V7a5 5 0 0 1 10 0v3',
  archive:'M2 3h20v5H2zM4 8v11q0 2 2 2h12q2 0 2-2V8M10 12h4',
  wrench:'M20.7 7a6 6 0 0 1-7.8 7.6l-6.3 6.2a2.5 2.5 0 0 1-3.4-3.6L9.5 11A6 6 0 0 1 17 3.1l-4.1 4 3.6 3.6z',
  pretty:'M3 5h9 M7 10h7 M7 15h12 M3 20h11 M19 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1z',
  min:'M3 12h18 M12 2v6m-3-3 3 3 3-3 M12 22v-6m-3 3 3-3 3 3',
  right:'M4 12h16m-6-6 6 6-6 6',
  raw:'M8 5H4v14h4 M16 5h4v14h-4 M9 12h.1 M12 12h.1 M15 12h.1'
});

Object.assign(paths,{
  wand:'M3 21l-1-1 12-12 2 2-12 12z M11 11l2 2 M6 2v5M3.5 4.5h5M19 2v4M17 4h4M19 13v6M16 16h6',
  documentCode:'M14 2H6q-2 0-2 2v16q0 2 2 2h12q2 0 2-2V8z M14 2v6h6 M10 12l-2.5 2.5L10 17m4-5 2.5 2.5L14 17'
});
