// Five-column pixel lettering stays crisp without external fonts.
const font = {
  W:'1111111515150a', X:'11110a040a1111', Q:'0e11111115120d',
  A:'0e11111f111111', B:'1e11111e11111e', C:'0f10101010100f', D:'1e11111111111e',
  E:'1f10101e10101f', F:'1f10101e101010', G:'0f10101311110f', H:'1111111f111111',
  I:'0e04040404040e', J:'0702020212120c', K:'11121418141211', L:'1010101010101f',
  M:'111b1515111111', N:'11191515131111', O:'0e11111111110e', P:'1e11111e101010',
  R:'1e11111e141211', S:'0f10100e01011e', T:'1f040404040404', U:'1111111111110e',
  V:'11111111110a04', Y:'11110a04040404', 0:'0e11131519110e', 1:'040c040404040e',
  2:'0e11010204081f', 3:'1e01010e01011e', 4:'02060a121f0202', 5:'1f10101e01011e',
  6:'0e10101e11110e', 7:'1f010204080808', 8:'0e11110e11110e', 9:'0e11110f01010e'
};
export function label(text, cx, y, scale, color) {
  let path = '';
  [...text].forEach((ch, i) => {
    if (ch === ' ') return;
    font[ch].match(/../g).forEach((row, j) => {
      for (let k = 0; k < 5; k++) if (parseInt(row,16) & (16 >> k))
        path += `M${6*i+k} ${j}h1v1h-1Z`;
    });
  });
  return `<path fill="${color}" transform="translate(${cx-(text.length*6-1)*scale/2} ${y}) scale(${scale})" d="${path}"/>`;
}
