export const FONT_FAMILIES=['Open Sans','Open Sans Condensed','Noto Serif','Arial','Verdana','Georgia'];
export const fontStack=family=>`"${FONT_FAMILIES.includes(family)?family:'Open Sans'}",sans-serif`;
let ready;
export function ensureFonts(){if(typeof document==='undefined'||!document.fonts)return Promise.resolve();return ready??=Promise.all([document.fonts.load('700 48px "Open Sans"'),document.fonts.load('700 48px "Open Sans Condensed"'),document.fonts.load('400 48px "Noto Serif"')]);}
