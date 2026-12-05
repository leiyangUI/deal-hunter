/* Minimal dependency-free QR Model 2 encoder for short redemption codes (Version 1-L). */
(()=>{
  const SIZE=21,DATA_CODEWORDS=19,EC_CODEWORDS=7;
  function multiply(x,y){let z=0;for(let i=0;i<8;i++){if(y&1)z^=x;y>>>=1;x<<=1;if(x&0x100)x^=0x11d}return z}
  function errorCorrection(data){const divisor=[87,229,146,149,238,102,21],result=Array(EC_CODEWORDS).fill(0);for(const byte of data){const factor=byte^result[0];result.shift();result.push(0);for(let i=0;i<EC_CODEWORDS;i++)result[i]^=multiply(divisor[i],factor)}return result}
  function toSvg(text){
    const bytes=Array.from(new TextEncoder().encode(String(text)));if(bytes.length>17)throw new RangeError('Redemption code is too long for the local QR encoder.');
    const bits=[];const append=(value,length)=>{for(let i=length-1;i>=0;i--)bits.push((value>>>i)&1)};
    append(4,4);append(bytes.length,8);bytes.forEach(byte=>append(byte,8));for(let i=0;i<Math.min(4,DATA_CODEWORDS*8-bits.length);i++)bits.push(0);while(bits.length%8)bits.push(0);
    const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((n,b)=>(n<<1)|b,0));for(let pad=0;data.length<DATA_CODEWORDS;pad++)data.push(pad%2?0x11:0xec);
    const stream=data.concat(errorCorrection(data)),streamBits=stream.flatMap(byte=>Array.from({length:8},(_,i)=>(byte>>>(7-i))&1));
    const matrix=Array.from({length:SIZE},()=>Array(SIZE).fill(null));
    const set=(row,col,dark)=>{if(row>=0&&row<SIZE&&col>=0&&col<SIZE)matrix[row][col]=Boolean(dark)};
    for(const [top,left] of [[0,0],[0,SIZE-7],[SIZE-7,0]])for(let dy=-1;dy<=7;dy++)for(let dx=-1;dx<=7;dx++){
      const row=top+dy,col=left+dx,inside=dx>=0&&dx<=6&&dy>=0&&dy<=6,dark=inside&&(dx===0||dx===6||dy===0||dy===6||(dx>=2&&dx<=4&&dy>=2&&dy<=4));set(row,col,dark);
    }
    for(let i=8;i<SIZE-8;i++){if(matrix[6][i]===null)set(6,i,i%2===0);if(matrix[i][6]===null)set(i,6,i%2===0)}
    const formatCopies=[[],[]];for(let i=0;i<=5;i++)formatCopies[0].push([8,i]);formatCopies[0].push([8,7],[8,8],[7,8]);for(let i=9;i<15;i++)formatCopies[0].push([14-i,8]);for(let i=0;i<8;i++)formatCopies[1].push([8,SIZE-1-i]);for(let i=8;i<15;i++)formatCopies[1].push([SIZE-15+i,8]);for(const position of formatCopies.flat())set(position[0],position[1],false);set(SIZE-8,8,true);
    let bit=0,upward=true;for(let right=SIZE-1;right>=1;right-=2){if(right===6)right=5;for(let step=0;step<SIZE;step++){const row=upward?SIZE-1-step:step;for(let offset=0;offset<2;offset++){const col=right-offset;if(matrix[row][col]!==null)continue;const value=bit<streamBits.length?streamBits[bit++]:0;set(row,col,Boolean(value)^((row+col)%2===0))}}upward=!upward}
    const formatData=(1<<3),remainder=formatData;let rem=remainder;for(let i=0;i<10;i++)rem=(rem<<1)^((rem>>>9)*0x537);const format=((formatData<<10)|rem)^0x5412;
    for(const copy of formatCopies)for(let i=0;i<copy.length;i++){const [r,c]=copy[i];set(r,c,((format>>>i)&1)!==0)}set(SIZE-8,8,true);
    let path='';for(let r=0;r<SIZE;r++)for(let c=0;c<SIZE;c++)if(matrix[r][c])path+='M'+(c+4)+' '+(r+4)+'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 29 29" role="img" aria-label="Redemption QR code" shape-rendering="crispEdges"><rect width="29" height="29" fill="#fff"/><path d="'+path+'" fill="#171914"/></svg>';
  }
  window.DHQR={toSvg};
})();
