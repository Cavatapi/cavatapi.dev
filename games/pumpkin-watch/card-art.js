import {drawTowerIcon} from './art.js';

// Explicit mappings keep a card's illustration stable across shops, slots and votes.
const magicFaces=Object.freeze({
  candle:'01',patch:'17',harvest:'19',moon:'18',thorn:'08',ember:'10',
  empress:'03',tower:'16',fool:'00',reaper:'15',death:'13',hanged:'12',hierophant:'05',hunter:'07',spores:'14',
  popstar:'11',judgement:'20',magnet:'02'
});
const catFaces=new Set(['feral','bat','ghost','corn','jack-o-caturn','seeds','candy','base','moon']);

export function cardArt(kind,id){
  if(kind==='template')return './cards/templates/purple.png';
  if(kind==='cats'&&catFaces.has(id))return `./cards/cats/${id}.png`;
  return `./cards/tarot/${kind==='magic'&&magicFaces[id]||'back'}.png`;
}

export function cardImage(kind,id,className='card-art'){
  const image=document.createElement('img');
  image.className=className;image.src=cardArt(kind,id);
  // Buttons already announce the card name and effect; art is decorative.
  image.alt='';image.draggable=false;image.decoding='async';
  image.width=73;image.height=113;
  return image;
}

// Compose a shared card face with an existing canvas/image. Sprite pixels are
// untouched; future upgrade icons can use the same frame and placement.
export function framedCard(sprite){
  const face=document.createElement('span');
  face.className='card-art sprite-card-art';face.setAttribute('aria-hidden','true');
  sprite.classList.add('card-inset');
  face.append(cardImage('template',null,'card-template-frame'),sprite);
  return face;
}

export function plantCardImage(type){
  const sprite=document.createElement('canvas');sprite.width=116;sprite.height=100;
  drawTowerIcon(sprite,type);
  return framedCard(sprite);
}

export function upgradeCardImage(type){
  const sprite=document.createElement('canvas');sprite.width=sprite.height=32;
  const g=sprite.getContext('2d'),rect=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  if(type==='candycorn'){
    rect('#342432',5,25,23,3);rect('#f6dda3',14,5,5,4);rect('#f6dda3',11,9,11,4);
    rect('#dc8047',8,13,17,6);rect('#eaa84e',5,19,23,6);rect('#f6cb69',5,23,23,3);
  }else if(type==='hotchocolate'){
    rect('#ead8b4',5,12,19,15);rect('#c7966d',7,25,15,3);
    rect('#ead8b4',23,14,6,11);rect('#332b3b',24,17,3,5);
    rect('#70422d',7,12,15,4);rect('#fff0d4',9,12,4,3);rect('#fff0d4',17,13,3,2);
    rect('#bdaebd',9,4,2,6);rect('#ddd1cf',17,2,2,7);rect('#bdaebd',11,2,2,3);
  }else if(type==='overalls'){
    rect('#547d95',7,5,4,10);rect('#547d95',21,5,4,10);rect('#41647d',7,13,18,10);
    rect('#41647d',7,23,7,6);rect('#41647d',18,23,7,6);rect('#7ca3ae',11,13,10,5);
    rect('#f1c66b',9,12,2,2);rect('#f1c66b',21,12,2,2);rect('#314855',7,27,7,2);rect('#314855',18,27,7,2);
  }else if(type==='boots'){
    rect('#a17047',7,9,6,12);rect('#a17047',20,9,6,12);rect('#d6b16d',7,9,6,2);rect('#d6b16d',20,9,6,2);
    rect('#8b573d',5,20,8,4);rect('#8b573d',20,20,8,4);rect('#483338',5,24,8,2);rect('#483338',20,24,8,2);
  }else{
    rect('#b95e67',5,7,7,15);rect('#b95e67',21,7,7,15);rect('#b95e67',9,21,15,6);
    rect('#e4cda5',5,5,7,7);rect('#e4cda5',21,5,7,7);rect('#e98c84',7,12,2,10);rect('#7d414f',12,25,9,3);
  }
  return framedCard(sprite);
}
