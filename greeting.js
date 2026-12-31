// Hand-drawn title, with a stepped bevel so that it scales like a sprite.
const han = [
  [
    '...##.......###',
    '########.######',
    '.##..##..##....',
    '..#..#...##....',
    '########.######',
    '...##....######',
    '...##....##.##.',
    '########.##.##.',
    '...##....##.##.',
    '.#.##.#..##.##.',
    '##.##.##.##.##.',
    '##.##.#.##..##.',
    '...##...##..##.',
    '.####..##...##.',
    '.###...##...##.',
  ],[
    '..###..........',
    '..############.',
    '.#############.',
    '.##.....##.....',
    '##......##.....',
    '..###########..',
    '..###########..',
    '..##....##.....',
    '..##....##.....',
    '###############',
    '###############',
    '........##.....',
    '........##.....',
    '........##.....',
    '........##.....',
  ],[
    '..##....##.....',
    '..##....##.....',
    '..##..########.',
    '#.##..########.',
    '#.###...##..##.',
    '#.####..##..##.',
    '#.##.#..##..##.',
    '#.##.##########',
    '..##.##########',
    '..##....###....',
    '..##...#####...',
    '..##...##.###..',
    '..##..###..###.',
    '..##.###....###',
    '..##.##......##',
  ],[
    '..........####.',
    '..############.',
    '..########.....',
    '..##...........',
    '.###...##......',
    '.##....##......',
    '.##############',
    '.##############',
    '.......##......',
    '...##..##..##..',
    '..###..##..###.',
    '.###...##...###',
    '###....##....##',
    '##..#####......',
    '....####.......',
  ]
]
const font = {
  2:'7e c3 c3 03 0e 38 e0 c0 ff', 0:'7e c3 c3 c3 c3 c3 c3 c3 7e',
  7:'ff ff 03 06 0c 18 18 30 30',
  H:'11 11 11 1f 11 11 11', A:'0e 11 11 1f 11 11 11', P:'1e 11 11 1e 10 10 10',
  Y:'11 11 0a 04 04 04 04', N:'11 19 19 15 13 13 11', E:'1f 10 10 1e 10 10 1f',
  W:'11 11 11 15 15 1b 11', R:'1e 11 11 1e 14 12 11', ' ':'00'
}
export function drawTitle(canvas) {
  const ctx=canvas.getContext('2d')
  canvas.width=310
  canvas.height=155
  function write(str, y, size, spacing, width, ink) {
    const start=(310-((width*size+spacing)*str.length-spacing))/2
    ctx.fillStyle=ink
    Array.from(str).forEach((ch,k)=>font[ch].split(' ').forEach((bits,row)=>{
      for(let i=0;i<width;i++) if (parseInt(bits,16)&(1<<i))
        ctx.fillRect(Math.round(start)+(width-i-1)*size+k*(width*size+spacing),y+row*size,size,size)
    }))
  }
  function star(x,y,s) {
    ctx.fillStyle='#ffce59'
    for(let d=-2;d<=2;d++){
      let r=[2,1,0][Math.abs(d)]
      ctx.fillRect(x-r*s,y+d*s,(2*r+1)*s,s)
    }
    ctx.fillStyle='#fff9bd'
    ctx.fillRect(x,y,s,s)
  }
  for (let x of [0,1]) {
    star(x?278:29,16,3)
    ctx.fillStyle='#ffca55'
    ctx.fillRect(x?226:48,17,36,2)
    ctx.fillRect(x?226:70,14,14,1)
    ctx.fillRect(x?226:70,21,14,1)
    star(x?296:12,139,2)
  }
  write('2027',9,3,7,8,'#872749')
  write('2027',6,3,7,8,'#fa8431')
  write('2027',4,3,7,8,'#ffde69')
  function glyphs(color,dy,pad) {
    ctx.fillStyle=color
    han.forEach((rows,k)=>rows.forEach((row,j)=>Array.from(row).forEach((p,i)=>{
      if(p==='#') ctx.fillRect(8+78*k+i*4-pad,49+j*4+dy-pad,4+2*pad,4+2*pad)
    })))
  }
  for(let d=0;d<=9;d++) glyphs('#391337',d,4)
  for(let d=0;d<=8;d++) glyphs('#b93435',d,2)
  glyphs('#f4682a',4,1)
  glyphs('#ffac2d',2,0)
  const gold=ctx.createLinearGradient(0,49,0,109)
  ;['#ffffec','#fff8cb','#ffe997','#ffd263','#ffbe44'].forEach((color,i)=>{
    gold.addColorStop(i/5,color)
    gold.addColorStop((i+1)/5,color)
  })
  glyphs(gold,0,0)
  write('HAPPY NEW YEAR',136,2,8,5,'#501c49')
  write('HAPPY NEW YEAR',134,2,8,5,'#fff2b5')
}
