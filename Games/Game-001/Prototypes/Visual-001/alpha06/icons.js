// The pictures of the interface, drawn in code (own drawings, no outside material). Machines match the buildings in the factory view.
const alphaIcons=(()=>{
 const svg=(size,inner,cls)=>'<svg viewBox="0 0 '+size+' '+size+'" class="'+(cls||'ico')+'" aria-hidden="true" focusable="false">'+inner+'</svg>'
 const p=(d,fill,more='')=>'<path d="'+d+'" fill="'+fill+'"'+more+'/>',l=(d,w=2,c='currentColor')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'
 const steel='#4f7fae',light='#86aed2',brick='#c9694a',brickDark='#9a4a35',roof='#66719a',roofDark='#4a5378',dark='#2b2426',glow='#ffc25a',hot='#f1862e'
 const wheel=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="5" fill="none" stroke="#e8c15c" stroke-width="2"/>'+l('M'+(x-4)+' '+y+'H'+(x+4)+'M'+x+' '+(y-4)+'V'+(y+4),1,'#e8c15c')
 return {
  mine:svg(48,p('M3 45 9 35 17 31 25 36 29 45Z','#7c5a40')+p('M9 35 17 31 20 39 12 41Z','#a87b54')+l('M22 45 29 14M43 45 36 14',3,steel)+l('M27 24H38M25 34H40M27 24 40 34M38 24 25 34',1.8,light)+p('M23 11H42V15H23Z',light)+wheel(32.5,7)+l('M32.5 12V38',1.4,'#d9d2c0')+p('M28 37H37V45H28Z',dark)+p('M30 40H35V45H30Z',glow),'machine'),
  smelter:svg(48,p('M32 4H40V26H32Z',brickDark)+p('M30.5 2H41.500V6H30.500Z',dark)+p('M5 22 24 11 43 22V45H5Z',brick)+p('M24 11 43 22V45H33V24Z',brickDark,' opacity=".55"')+p('M2 23 24 9 46 23 43 26 24 14 5 26Z',roof)+p('M15 45V35A9 9 0 0 1 33 35V45Z',dark)+p('M18 45V36A6 6 0 0 1 30 36V45Z',hot)+p('M21 45V39A3 3 0 0 1 27 39V45Z',glow),'machine'),
  depot:svg(48,p('M4 21 24 9 44 21V45H4Z',brick)+p('M24 9 44 21V45H36V23Z',brickDark,' opacity=".5"')+p('M1 22 24 6 47 22 44 26 24 12 4 26Z',roof)+p('M10 27H38V45H10Z',dark)+l('M10 31H38',1.4,roofDark)+[[13,39],[23,39],[18,33]].map(([x,y])=>p('M'+x+' '+y+'H'+(x+12)+'V'+(y+5)+'H'+x+'Z',light)+p('M'+x+' '+(y+3)+'H'+(x+12)+'V'+(y+5)+'H'+x+'Z',steel)).join(''),'machine'),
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
