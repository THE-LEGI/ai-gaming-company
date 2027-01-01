    const frontCache=new Map(), limit=768*1024;
    let usedFront=0;
    const stablePart=a=>a.t||a.o&&['house','birch','boulders','lookout','fence','oak','barn','cabin'].includes(a.o.type);
    function releaseFront(){for(const q of frontCache.values())q.cv.width=q.cv.height=0;frontCache.clear();usedFront=0}
    function frontLayer(g,f,x0,y0){
      const r=f[0],s=K.sc, x=Math.max(0,x0), y=Math.max(0,y0);
      const w=Math.min(K.CW,Math.ceil(I.ox+r[2]*s))-x,h=Math.min(K.CH,Math.ceil(I.oy+r[3]*s))-y;
      const direct=()=>{for(const a of f[1])a.draw(g,bare)};
      if(!window.EFQuickFront){if(frontCache.size)releaseFront();return direct()}
      if(performance.now()-I.camMovedAt<110||!f.staticView||w*h<256||w*h>limit||typeof OffscreenCanvas==='undefined'||!f[1].every(stablePart)||g.globalAlpha!==1||g.globalCompositeOperation!=='source-over'||env.hazard.shake.some(Boolean))return direct();
      const l=K.lightK,key=[I.ox,I.oy,s,x,y,w,h,K.contentKey(),...l.sky,Math.round(l.amb*1024),Math.round(l.sunI*1024),Math.round(env.dark*1024),...l.L.map(v=>Math.round(v*4096)),g.lineJoin,g.lineCap].join(',');
      let q=frontCache.get(f);
      if(!q||q.key!==key){
        if(!q||q.w!==w||q.h!==h){
          if(frontCache.size>=8||usedFront+w*h>limit){releaseFront()}
          if(frontCache.has(f)){usedFront-=q.w*q.h;q.cv.width=0}
          const cv=new OffscreenCanvas(w,h),c=cv.getContext('2d');
          if(!c)return direct();q={cv,c,w,h};frontCache.set(f,q);usedFront+=w*h;
        }
        const c=q.c;c.resetTransform();c.clearRect(0,0,w,h);c.save();c.translate(-x,-y);
        c.lineCap=g.lineCap;c.lineJoin=g.lineJoin;c.lineWidth=g.lineWidth;
        for(const a of f[1])a.draw(c,bare);
        c.restore();q.key=key;
      }
      g.drawImage(q.cv,x,y);
    }
