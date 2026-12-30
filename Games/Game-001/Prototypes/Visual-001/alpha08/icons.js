// The pictures of the interface, drawn in code (own drawings, no outside material). Machines match the looks of the buildings in the factory view.
const alphaIcons=(()=>{
 const svg=(size,inner,cls)=>'<svg viewBox="0 0 '+size+' '+size+'" class="'+(cls||'ico')+'" aria-hidden="true" focusable="false">'+inner+'</svg>'
 const p=(d,fill,more='')=>'<path d="'+d+'" fill="'+fill+'"'+more+'/>',l=(d,w=2,c='currentColor')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'
 // ---- the three buildings in five looks each (ALPHA 08A), k = 0..4 as in world/progress.js: 0 timber and field stone, 1 braced timber and brick, 2 steel,
 // 3 guards, filter, roof lights, 4 modern. The outline changes too, so the looks differ at 34 px. Lamps and light strips take their colour from the theme (--glow, --led in style.css).
 const wood='#b9824c',woodLight='#dcaa6e',woodDark='#7d5231',stone='#a7a194',stoneDark='#7e796f',steel='#4f7fae',light='#86aed2',brick='#c9694a',brickDark='#9a4a35',roof='#66719a',roofDark='#4b5a82',sheet='#93a1b1',tile='#a5442e',teal='#3f88a4',white='#dbe5eb',red='#d2553d',metal='#b4c6d2',metalDark='#8199a8',yellow='#efbe45',dark='#2b2426',glow='#ffc25a',hot='#f1862e',cool='#a6ecff'
 const box=(x,y,w,h,fill,more)=>p('M'+x+' '+y+'h'+w+'v'+h+'h'+-w+'Z',fill,more),lamp=(x,y,w=4,h=2.6,c=glow)=>box(x,y,w,h,c,lit(c)),lit=c=>c===cool?' class="led"':' class="lamp"',shade=' opacity=".45"'
 const cobbles=l=>l.map(([x,y])=>box(x,y,4.4,2.6,'#c4beb0')+box(x+3,y+3.4,3.6,2.4,stoneDark)).join('')
 const wheel=(x,y,c='#e8c15c')=>'<circle cx="'+x+'" cy="'+y+'" r="5" fill="none" stroke="'+c+'" stroke-width="2"/>'+l('M'+(x-4)+' '+y+'H'+(x+4)+'M'+x+' '+(y-4)+'V'+(y+4),1,c)
 const mine=k=>{const leg=[wood,'#98683f',steel,metalDark,white][k],arm=[woodLight,wood,light,steel,metal][k],foot=[stone,brick,metalDark,metalDark,metalDark][k],top=k>2
  // engine house on the left
  const house=k<3?p('M3 31 11 26 20 31V45H3Z',woodDark)+l('M7.5 31V41M11.5 29V41M15.5 31V41',1.2,wood)+(k?box(2,40,18,5,k>1?stone:brick)+(k>1?lamp(6.500,32,9,5):l('M2 42.5H20',1,brickDark)):cobbles([[2,39],[8,40],[14,39]]))+p('M1 32 11 23 22 32 19.5 34 11 27 3.5 34Z',k>1?roof:'#94683f')
   :box(2,28,18,17,k>3?white:steel)+l('M6.5 29V44M11 29V44M15.5 29V44',1,k>3?metal:light)+p('M1 28.5V25L21 23V28.500Z',k>3?metal:roof)+lamp(4.5,31.5,13,4.5)+(k>3?box(2,41,18,4,teal):'')
  // headframe on the right, under it the shaft; the rope wheel on top, later with a hoist beam above it and a control cabin behind
  const frame=l('M24 44 29 14M43 44 38 14',[3.4,3.4,3,3.4,4][k],leg)+(k<4?l('M26.5 29H40.5M25 39H42M28 18 40.5 29M39 18 26.5 29'+(k?'M26.5 29 42 39M40.5 29 25 39':''),k<2?1.9:1.6,arm):l('M27.5 25H39.5M25.5 35H41.5',2.4,teal))
  const beam=k===3?yellow:metal,rail=[,metal,yellow,yellow,teal][k]
  return house+(k>3?box(43,31,2,14,metalDark)+box(38.5,20.5,9,10.5,metal)+box(37.5,18.5,10.5,2.8,teal)+lamp(41.500,23,6,4.5):'')+l('M33.5 12V38',1.2,'#e5dfcf')+frame+(k===1?l('M25.5 24H30M37 24H41.5M24 34H28.5M38.5 34H43',2.4,light):'')+box(21.5,43,6,3,foot)+box(40,43,6,3,foot)+box(29.5,38,8,7,dark)+lamp(31.5,41,4,4)
   +(k<2?box(26,11,15,3.6,leg):box(23,13,21,3,k===2?light:k===3?metal:white))+(k?l('M23.5 12.5V9.5H'+(top?26:28)+'M43.5 12.5V9.5H'+(top?41:39),1.4,rail):'')
   +(top?l('M27 12.5V2H40V12.5',2,beam)+wheel(33.5,8.5,k>3?'#e8c15c':metal)+(k>3?lamp(24,16.5,4,2.4,cool)+lamp(39,16.5,4,2.4,cool):lamp(20.5,17)+lamp(42.5,17)):wheel(33.5,7))}
 const mouth=k=>k<4?p('M15 45V35.5A9 9 0 0 1 33 35.5V45Z',dark)+p('M18 45V36.5A6 6 0 0 1 30 36.5V45Z',hot)+p('M21 45V40A3 3 0 0 1 27 40V45Z',glow,lit(glow)):box(14,31,20,14,dark)+box(17,34.5,14,10.5,hot)+box(20.5,38.5,7,6.5,glow,lit(glow))
 const smelter=k=>{const wall=[stone,brick,brick,metal,teal][k],top=[11,6,4,3,2][k],pipe=[stoneDark,brickDark,brickDark,white,white][k]
  return box(33,top,7,26-top,pipe)+box(32,top-1.5,9,3.4,k<4?dark:red)+(k===4?l('M31.5 11H41.5M31.5 17H41.5',1.6,yellow):k?l('M33.5 '+(top+5)+'H39.5M33.5 '+(top+10)+'H39.5',1.6,k===3?red:dark):box(34,16,3,2.4,stone))
   +(k===3?l('M42 45V20Q42 15.5 45 15.5',3.4,metalDark)+box(40,24,7.5,9,metal)+l('M41.5 27H46M41.5 30H46',1.2,metalDark):'')
   +(k<4?p('M5 22 24 12 43 22V45H5Z',wall)+p('M24 12 43 22V45H33V24Z',[stoneDark,brickDark,brickDark,metalDark][k],shade):box(4,20,40,25,wall)+l('M8.5 21V44M39.5 21V44',1,white))
   +(k===0?cobbles([[7,26],[8,37],[35,27],[36,36],[21,19]]):k===1?l('M5 30H14M34 30H43',1.8,dark)+box(8,26.5,3,7,dark)+box(37,26.5,3,7,dark):k===2?l('M7 23V45M41 23V45M7 28.5H41',2.4,steel):k===3?l('M7 29H12M36 29H42M7 37H11M37 37H42',1.2,metalDark):'')
   +(k<4?p('M2 23 24 9.5 46 23 43 26 24 14.5 5 26Z',['#94683f',tile,sheet,roofDark][k])+(k>1?box(19,8.5,10,4,light)+l('M20.5 10.5H27.5',1,roof):''):p('M2 21 6 15H42L46 21Z',roofDark)+box(12,11.5,18,3.5,metal)+lamp(14,12.6,14,1.8,cool)+lamp(10,24.5,28,2.4,cool))
   +mouth(k)+(k===3?box(11.5,31,4,14,white)+box(32.5,31,4,14,white)+p('M11.5 31 16 25.5H32L36.5 31Z',white)+l('M12 31H36',1.2,metalDark):k===4?l('M14 29.5H34',2.2,yellow):'')}
 const bars=l=>l.map(([x,y])=>box(x,y,12,2.8,light)+box(x,y+2.8,12,2.2,steel)).join('')
 const depot=k=>{const wall=[wood,brick,'#7f97ad',metal,white][k]
  return p('M4 21 24 10 44 21V45H4Z',wall)+[l('M7.5 23V41M41 23V41M12 20V26M18 17V26M24 14V26M30 17V26M36 20V26',1.2,woodDark),p('M24 10 44 21V45H37V23Z',brickDark,shade),l('M5.5 23V45M42.5 23V45M6 25H42',2.6,steel),l('M5 25.5H43M5 35H11M37 35H43',1.2,metalDark),p('M7 22 24 12 41 22Z',teal)+l('M4 24.5H44',2.4,steel)][k]
   +(k===0?cobbles([[3,40],[37.5,40]]):box(4,41.5,40,3.5,k===1?stoneDark:stone))
   +(k===4?box(14,4.5,20,9,steel)+lamp(15.5,6.5,17,5,cool)+box(12.5,3,23,2.4,roofDark):'')+p('M1 22 24 7 47 22 44 26 24 13 4 26Z',['#94683f',tile,roof,roof,roofDark][k])
   +(k===0?l('M10 18.5 13 21M17 14 20 16.5M38 18.5 35 21M31 14 28 16.5',1.2,woodDark):k===1?l('M4.5 24.7 24 12.2 43.5 24.7',1.8,white):k===3?p('M8.5 17.2 17 11.6 19 14.5 10.5 20Z',cool,lit(cool))+p('M39.5 17.2 31 11.6 29 14.5 37.5 20Z',cool,lit(cool)):'')
   +box(10,27,28,18,dark)+(k===4?box(10,27,28,8,metal)+l('M10 29.5H38M10 32.2H38',1.1,metalDark)+lamp(10,24.8,28,2,cool)+bars([[12,40],[25,40]])+lamp(4.5,28,4,5,cool):bars([[13,39.5],[23,39.5],[18,34]]))
   +(k===1?box(8,27,3.5,18,woodDark)+box(36.5,27,3.5,18,woodDark):k===2?box(9,24,30,3.5,light)+l('M4 45H44',2,yellow):k===3?l('M9.5 45V27.5M38.5 45V27.5',2.4,yellow)+l('M9.5 42V38M9.5 34V30M38.5 42V38M38.5 34V30',2.4,dark)+lamp(21,22.5,6,3):'')}
 const five=f=>[0,1,2,3,4].map(k=>svg(48,f(k),'machine'))
 return {
  mine:five(mine),smelter:five(smelter),depot:five(depot),       // one picture for each stage of the building
  ore:svg(16,p('M2 11 4 5 9 2 14 6 14 12 9 14 4 14Z','#c98a5a')+p('M9 2 14 6 14 12 10 9Z','#8f5c38')+p('M4 5 9 2 10 9 5 8Z','#e8b58a')),
  steel:svg(16,p('M4 5H14L12 9H2Z','#d6e8f2')+p('M2 9H12V13H2Z','#93bcd8')+p('M12 9 14 5V9L12 13Z','#5f8aa8')),
  coin:svg(16,'<circle cx="8" cy="8" r="6.5" fill="#f2ab3a"/><circle cx="8" cy="8" r="4.6" fill="#ffd277"/>'+l('M8 5.800V10.2',1.6,'#a0641c')),
  factory:svg(24,l('M3 20V10L8 13V10L13 13V6L16 4V20ZM19 20V9M3 20H21')),
  research:svg(24,l('M9 3H15M10 3V9L4.5 18.500A1.6 1.6 0 0 0 6 21H18A1.6 1.6 0 0 0 19.5 18.500L14 9V3M7.5 15H16.5')),
  contracts:svg(24,l('M6 4H18V21H6ZM9 4V2.800H15V4M9 10H15M9 14H15M9 18H12')),
  company:svg(24,l('M4 21V8H12V21M12 21V3H20V21M2.5 21H21.500M7 12H9M7 16H9M15 7H17M15 11H17M15 15H17')),
  settings:svg(24,l('M4 7H13M19 7H20M4 12H5M11 12H20M4 17H11M17 17H20')+'<circle cx="16" cy="7" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="12" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="14" cy="17" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/>'),
  full:svg(24,l('M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',2.4)),
  close:svg(24,l('M6 6 18 18M18 6 6 18',2.6)),
  more:svg(24,l('M9 5 16 12 9 19',2.4))
 }
})()
if(typeof module!=='undefined')module.exports=alphaIcons
