/* Minha Performance • modelos cinemáticos ilustrativos em metros.
   +Y vertical, +Z anterior. As variações mantêm identificação exata com a ficha. */
(function(root){
'use strict';
const rad=Math.PI/180, sin=d=>Math.sin(d*rad), cos=d=>Math.cos(d*rad);
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,n)=>[a[0]*n,a[1]*n,a[2]*n];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.sqrt(dot(a,a)),unit=a=>mul(a,1/(len(a)||1));
const lerp=(a,b,t)=>a+(b-a)*t,mix=(a,b,t)=>add(a,mul(sub(b,a),t));
const rot=(d,r=1)=>[0,cos(d)*r,sin(d)*r],side=[1,0,0];
const local=(p,x,y,z)=>add(add(p.hip,[x,0,0]),add(mul(p.up,y),mul(p.front,z)));
function joint(A,B,hint,L=.31,M=.32){
 const d=Math.max(1e-7,len(sub(B,A))),axis=unit(sub(B,A)),u=Math.min(L,(d*d+L*L-M*M)/(2*d));
 let normal=sub(hint,mul(axis,dot(axis,hint)));
 if(len(normal)<1e-6)normal=cross(axis,Math.abs(axis[0])<.8?side:[0,1,0]);
 return add(add(A,mul(axis,u)),mul(unit(normal),Math.sqrt(Math.max(0,L*L-u*u))));
}
function body(hip=[0,.94,0],lean=0){
 const p={hip,lean,up:rot(lean),front:rot(lean+90),yaw:62,pitch:10,props:[]};
 p.bar=(A,B,r=.02,mat='steel')=>p.props.push({A,B,r,mat});
 p.box=(c,size,mat='pad',angle=0)=>p.props.push({c,size,mat,angle});
 p.head=local(p,0,.71,.019);p.neck=local(p,0,.59,0);p.chest=local(p,0,.42,0);
 for(const s of [-1,1]){
   const hip=local(p,s*.096,0,0),shoulder=local(p,s*.209,.535,0);
   const elbow=add(shoulder,[s*.025,-.308,0]),knee=add(hip,[0,-.44,0]);
   p[s]={hip,shoulder,knee,ankle:add(knee,[0,-.42,0]),elbow,hand:add(elbow,[0,-.32,.035])};
 }
 return p;
}
function pose(id,t,alt=false){
 if([6,40,41,42,43,85].includes(id)||id>=63&&id<=73)return floor(id,t,alt);
 if(id>=29&&id<=36||id>=59&&id<=61||[83,84,86].includes(id))return arms(id,t,alt);
 if(id<17||id>=44&&id<=51)return upper(id,t,alt);
 return lower(id,t,alt);
}

// Articulated upper-body movements. Parameters in metres, angles in degrees.
function upper(id,t,alt){
  const both=[-1,1], h=[1,0,0], v=[0,1,0], z=[0,0,1];
  let p;
  function leg(a,foot){
    a.ankle=foot;
    a.knee=joint(a.hip,a.ankle,[0,1,1],.44,.42);
  }
  function arm(a,hand,bend){
    a.hand=hand;
    a.elbow=joint(a.shoulder,hand,bend);
  }
  function rail(center,direction,r,thickness=.024,material='steel'){
    p.bar(add(center,mul(direction,-r)),add(center,mul(direction,r)),thickness,material);
  }
  function support(x,y,back){
    const foot=[x,.035,back];
    rail(foot,h,.215,.032,'dark');
    p.bar(foot,[x,y,back],.035);
  }
  function seat(back=true){
    support(0,.365,0);
    p.box([0,.375,0],[.35,.083,.39]);
    if(back){
      p.box(local(p,0,.345,-.155),[.31,.73,.079],'pad',p.lean);
      p.bar([0,.32,0],local(p,0,.63,-.218),.032,'dark');
    }
    for(const s of both)leg(p[s],[s*.176,.08,.459]);
  }
  function hanging(s,a){
    a.elbow=add(a.shoulder,[s*.038,-.307,.013]);
    a.hand=add(a.elbow,[s*.027,-.305,.093]);
  }
  function overhead(s,a,machine){
    const x=s*lerp(.46,.192,t**3.5);
    arm(a,add(a.shoulder,[x-s*.209,lerp(.182,.622,t),lerp(.116,.038,t**3.5)]),[s,-.45,.35]);
    if(machine){
      const grip=add(a.hand,[s*.103,0,0]);
      p.bar(add(a.hand,[-s*.09,0,0]),grip,.022,'gold');
      p.bar(grip,[s*.305,1.48,-.325],.025);
    }else a.db=unit([1,0,-s*.23]);
  }
  function lateral(s,a,base,reverse){
    const outside=unit([s,0,.16]);
    const d=lerp(reverse?-5:11,90,t);
    const lift=(q,l)=>mul(unit(add(mul(outside,sin(q)),mul(base,cos(q)))),l);
    a.elbow=add(a.shoulder,lift(d,.31));
    a.hand=add(a.elbow,lift(d-10,.32));
    a.db=reverse?p.up:unit([-.16*s,.104*t,1]);
    a.dbSize=.79;
  }
  // Bench and floor variants share arm lengths but have distinct range and grip.
  if(id===1||id===2||id===44||id===45||id===46||id===49){
    const floor=id>=44;
    p=body([0,floor ? .126:.54,0],id===2?-55:-90);
    p.yaw=id===49?70:id===2?62:123;
    p.head=local(p,0,.71,-.012);
    p.pitch=id===49?13:id===2?18:29;
    if(!floor){
      p.box(local(p,0,.4,-.156),[.311,.94,.08],'pad',p.lean);
      if(id===2)p.box([0,.385,.084],[.33,.08,.28]);
      else p.box([0,.384,.145],[.311,.08,.156]);
      const rear=local(p,0,.682,-.206);
      support(0,rear[1],rear[2]);
      support(0,.339,.111);
      p.bar([0,.306,rear[2]],[0,.306,.111],.032,'dark');
    }
    for(const s of both){
      const a=p[s];
      leg(a,[s*(floor ? .178:.229),.08,floor ? .596:.438]);
      if(id===46){
        const q=lerp(2,84,t);
        const reach=(deg,l)=>[s*l*cos(deg),l*sin(deg),0];
        a.elbow=add(a.shoulder,reach(q,.31));
        a.hand=add(a.elbow,reach(q+20,.32));
        a.db=z;
        a.dbSize=.82;
      }else if(id===49){
        const q=lerp(6,-72,t);
        arm(a,add(a.shoulder,add([-s*.158,0,0],rot(q,.59))),[s*.75,0,-1]);
      }else{
        const x=s*lerp(id===45 ? .365:.452,id===45 ? .168:.194,t**2.7);
        const y=lerp(floor ? .278:id===2 ? .386:.259,.621,t);
        const forward=lerp(id===45 ? .262:id===2 ? .157:.18,.012,t**2.7);
        arm(a,add(a.shoulder,[x-s*.209,y,forward]),[s*(id===45 ? .475:.8),-.22,.60]);
        a.db=id===45?z:unit([1,0,-s*.18]);
      }
    }
    if(id===49){
      const middle=mix(p[1].hand,p[-1].hand,.5);
      rail(middle,v,.118,.018);
      for(const s of both)rail(add(middle,[0,s*.095,0]),v,.036,.096,'gold');
    }
  }else if(id===3||id===4||id===5||id===14){
    const seated=id!==5,reverse=id===14;
    p=body([0,seated ? .53:.886,0],reverse?6:seated?0:9);
    p.yaw=reverse?142:35;
    p.pitch=23;
    if(seated){
      seat(!reverse);
      if(reverse)p.box(local(p,0,.321,.155),[.237,.302,.072],'pad',p.lean);
      const mast=reverse ? .287:-.271;
      support(0,1.54,mast);
      p.bar([0,1.535,mast],[0,1.535,0],.027);
      rail([0,1.535,0],h,id===4 ? .44:.277);
    }
    for(const s of both){
      const a=p[s];
      if(!seated)leg(a,[s*.155,.08,s*.213]);
      if(id===4){
        arm(a,[s*lerp(.395,.25,t),.981-.037*sin(180*t),lerp(.177,.615,t)],[s*.69,-.615,-.56]);
        rail(a.hand,h,.105,.02,'gold');
        p.bar([s*.44,1.535,0],[s*.44,1.535,.396],.024);
        p.bar([s*.44,1.535,.396],add(a.hand,[s*.105,0,0]),.022);
      }else{
        const q=lerp(77,-13,reverse?1-t:t);
        const swing=(angle,l)=>[s*l*sin(angle),0,l*cos(angle)];
        const drop=id===5 ? .073:.041;
        a.elbow=add(a.shoulder,add(swing(q+10,Math.sqrt(.31*.31-drop*drop)),[0,-drop,0]));
        a.hand=add(a.elbow,swing(q-10,.32));
        if(seated){
          rail(a.hand,v,.092,.019,'gold');
          const pivot=[s*.234,1.535,0];
          const tip=[a.hand[0],1.535,a.hand[2]];
          p.bar(pivot,tip,.022);
          p.bar(tip,add(a.hand,[0,.087,0]),.017);
        }else{
          const anchor=[s*1.084,1.554,-.244];
          p.bar(anchor,[anchor[0],.06,anchor[2]],.023,'dark');
          p.bar(anchor,a.hand,.007,'cable');
          rail(a.hand,v,.065,.021,'gold');
        }
      }
    }
  }else if(id===7||id===8||id===9){
    p=body([0,.53,0],id===7?-10:id===8?8:-4);
    p.yaw=id===7?28:61;
    p.pitch=12;
    seat(false);
    if(id===7){
      const y=lerp(1.615,1.016,t);
      const center=[0,y,.125-.065*t**5];
      rail(center,h,.523,.019);
      p.bar(center,[0,1.884,.125],.009,'cable');
      rail([0,.657,.329],h,.248,.064,'pad');
      p.bar([0,.657,.329],[0,.35,.329],.026);
      p.bar([0,.35,.329],[0,.35,0],.026);
      for(const s of both){
        arm(p[s],[s*.399,y,center[2]],[s*.34,-1,-.18]);
        rail(p[s].hand,h,.073,.022,'gold');
      }
    }else if(id===8){
      p.box(local(p,0,.342,.155),[.26,.275,.081],'pad',p.lean);
      p.bar([0,.905,.235],[0,.136,.235],.033);
      rail([0,.127,.453],h,.435);
      p.bar([0,.127,.235],[0,.127,.453],.032);
      for(const s of both){
        const a=p[s];
        const u=[s*.293,.943+.034*sin(180*t),lerp(.678,.228,t)];
        arm(a,u,[s*.413,-.544,-1]);
        rail(a.hand,v,.106,.021,'gold');
        p.bar([s*.427,.127,.453],add(u,[0,-.106,0]),.026);
      }
    }else{
      const grip=[0,.867,lerp(.571,.193,t)];
      p.bar(grip,[0,.512,1.047],.008,'cable');
      for(const s of both){
        const a=p[s];
        leg(a,[s*.137,.229,.764]);
        a.toe=rot(30);
        p.box([s*.14,.262,.869],[.175,.327,.053],'dark',30);
        p.bar([s*.14,.252,.871],[s*.14,.046,.947],.02);
        arm(a,add(grip,[s*lerp(.094,.148,t),0,-.045]),[s*.68,-.453,-1]);
        p.bar(grip,a.hand,.018);
        rail(a.hand,v,.072,.019,'gold');
      }
    }
  }else if(id===10||id===47||id===48||id===50){
    const bench=id===10,knee=id===48,fly=id===50;
    p=body([0,bench ? .88:.852,0],bench?70:knee?64:fly?66:55);
    p.yaw=fly?35:67;
    p.pitch=fly?21:13;
    if(bench){
      support(-.175,.345,-.136);
      support(-.175,.345,.547);
      p.box([-.175,.38,.256],[.31,.08,.92]);
    }
    for(const s of both){
      const a=p[s];
      const spread=bench ? .282:.163;
      leg(a,[s*spread,.08,knee?-s*.245:bench?-.105:.015]);
      if(s===-1&&bench){
        a.knee=[-.17,.46,.107];
        a.ankle=[-.17,.502,-.311];
        a.toe=[0,-1,0];
        arm(a,[-.185,.468,.637],[-1,0,-1]);
      }else if(s===-1&&knee){
        arm(a,add(a.knee,[0,.096,0]),[-1,0,-1]);
      }else if(fly){
        lateral(s,a,p.front,true);
      }else{
        arm(a,add(a.shoulder,[s*lerp(.04,.094,t),lerp(-.62,-.251,t),lerp(.002,-.258,t)]),[s*.27,.12,-1]);
        a.db=z;
        a.dbSize=.92;
      }
    }
  }else if(id===11){
    p=body([0,.917,0],24);
    p.yaw=65;
    const q=lerp(78,167,t);
    for(const s of both){
      const a=p[s];
      leg(a,[s*.155,.08,.075]);
      a.elbow=add(a.shoulder,rot(q+5,.31));
      a.hand=add(a.elbow,rot(q-5,.32));
      rail(a.hand,h,.057,.02,'gold');
    }
    const grip=mix(p[1].hand,p[-1].hand,.5);
    rail(grip,h,.287,.016);
    p.bar(grip,[0,2.029,1.246],.008,'cable');
    p.bar([0,2.029,1.246],[0,.046,1.246],.022,'dark');
  }else{
    const machine=id===16;
    p=body([0,machine ? .53:.932,0],machine?-6:0);
    p.yaw=id===15?18:25;
    p.pitch=8;
    if(machine){
      seat();
      support(0,1.48,-.325);
      rail([0,1.48,-.325],h,.313);
    }
    for(const s of both){
      const a=p[s];
      if(!machine)leg(a,[s*.183,.08,.01]);
      if(id===12||machine)overhead(s,a,machine);
      else if(s===1||id===13){
        lateral(s,a,unit([0,-1,id===15 ? .322:.059]),false);
        if(id===15){
          delete a.db;
          const anchor=[-.658,.105,.289];
          p.bar(anchor,a.hand,.008,'cable');
          rail(a.hand,z,.068,.023,'gold');
          rail(anchor,z,.064,.049,'dark');
        }
      }else hanging(s,a);
    }
  }
  return p;
}

// Pernas, quadril e panturrilhas. As cadeias com os pés apoiados usam cinemática inversa.
function lower(id,t,alt){
  let p;
  const sides=[-1,1], f=[0,0,1], r=[1,0,0];
  const is=(...nums)=>nums.includes(id);
  function pose(y,z,lean,yaw=68){ p=body([0,y,z],lean); p.yaw=yaw; }
  function plant(s,x,y,z,bend=[0,0,1],tilt=0){
    const a=p[s];
    a.ankle=[s*x,y+.08*cos(tilt)+.19*sin(tilt),z+.19*(1-cos(tilt))+.08*sin(tilt)];
    a.toe=[0,-sin(tilt),cos(tilt)];
    a.knee=joint(a.hip,a.ankle,bend,.44,.42);
  }
  function reach(s,h,d=[0,-1,-.3]){
    const a=p[s];
    a.hand=h; a.elbow=joint(a.shoulder,h,d);
  }
  function weight(s,out=.06){
    const a=p[s];
    a.elbow=add(a.shoulder,[s*out*.55,-.303,-.007]);
    a.hand=add(a.elbow,[s*out*.45,-.312,.033]); a.db=f; a.dbSize=.86;
  }
  function rod(y,z,w,rad=.018,mat='steel'){
    p.bar([-w,y,z],[w,y,z],rad,mat);
  }
  function seat(y,z,d,w=.41){
    p.box([0,y-.042,z],[w,.084,d]);
    for(const i of [-1,1]){
      p.bar([0,.038,z+i*d*.33],[0,y-.05,z+i*d*.33],.035);
      rod(.036,z+i*d*.33,w*.61,.034,'dark');
    }
  }
  function grip(s,y,z,x=.24){
    p.bar([s*x,y,z-.083],[s*x,y,z+.083],.021,'gold');
    reach(s,[s*x,y,z]);
  }
  function shelf(y,z,w=.49){
    p.box([0,y/2,z],[w,y,.23],'dark');
    p.box([0,y-.016,z],[w+.013,.032,.24]);
  }
  if(is(17,21,53,74,76)){
    const lean=id===17?7+25*t:4+23*t;
    pose(.933-.45*t,-.193*t,lean,id===21?45:59);
    for(const s of sides){
      const a=p[s];
      plant(s,.176,0,0,[s*.38,0,1]);
      a.toe=[s*sin(16),0,cos(16)]; a.sole=[0,-1,0];
      if(id===17){
        reach(s,local(p,s*.38,.538,-.102),[s*.45,-1,-.5]);
        p.bar(local(p,s*.592,.538,-.102),local(p,s*.686,.538,-.102),.157,'dark');
        p.bar(local(p,s*.685,.538,-.102),local(p,s*.70,.538,-.102),.06,'gold');
      } else if(id===21){
        reach(s,local(p,s*.065,.421,.198),[s*.42,-1,.3]);
      } else if(id===53)weight(s,.134);
      else{
        a.elbow=add(a.shoulder,rot(147-50*t,.31));
        a.hand=add(a.elbow,rot(127-52*t,.32));
      }
    }
    if(id===17)p.bar(local(p,-.78,.538,-.102),local(p,.78,.538,-.102),.02);
    if(id===21){
      const c=local(p,0,.345,.198);
      p.bar(add(c,rot(0,.12)),add(c,rot(180,.12)),.022);
      for(const i of sides)p.bar(add(c,[0,i*.088,0]),add(c,[0,i*.139,0]),.092,'gold');
    }
  } else if(is(20,52,54,75,77)){
    const raised=is(54,77), forward=id===52;
    const step=raised?1:Math.min(1,t*1.39);
    const shift=forward ? .91*step:0;
    pose((raised ? .892:.934)-(raised ? .389:.439)*t,shift-(raised ? .24:.255*step),6+t*10,74);
    const lift=raised?0:.074*sin(180*step);
    plant(1,.109,forward?lift:0,shift);
    const height=id===54 ? .171:id===77 ? .252:0;
    plant(-1,.109,height+(forward?0:lift),shift-.91*step,f,raised?48:61*step);
    if(raised)shelf(height,-.75);
    if(id===77){
      p.bar([-.405,.03,.138],[-.405,1.135,.138],.027);
      p.bar([-.405,1.135,-.09],[-.405,1.135,.273],.022,'gold');
    }
    for(const s of sides){
      if(is(20,52))weight(s);
      else if(id===77&&s<0) reach(s,[s*.405,1.135,.138]);
      else reach(s,local(p,s*.086,.415,.202),[s*.55,-1,.25]);
    }
  } else if(is(23,25,55)){
    const single=id===55;
    pose(.93-(id===23 ? .106:.056)*t,-(single ? .192:.25)*t,4+(single?70:id===25?71:64)*t,73);
    for(const s of sides){
      const a=p[s];
      if(single&&s===-1){
        a.knee=add(a.hip,rot(182+69*t,.44));
        a.ankle=add(a.knee,rot(204+56*t,.42)); a.toe=rot(90+76*t);
      } else plant(s,.119,0,0);
      if(single&&s===1){
        a.elbow=add(a.shoulder,[.216,-.222,0]); a.hand=add(a.elbow,[.23,-.22,.021]);
      }else{
        a.elbow=add(a.shoulder,rot(173+4*t,.31));
        a.hand=add(a.elbow,rot(167+11*t,.32)); a.db=single?f:r; a.dbSize=.9;
      }
    }
  } else if(id===18){
    pose(.49,-.24,-45,69);
    p.box(local(p,0,.312,-.16),[.43,.804,.092],'pad',-45);
    p.box(local(p,0,-.13,.075),[.428,.095,.337],'pad',-45);
    const dir=rot(46), up=rot(-44), center=add(p.hip,mul(dir,.854-.339*t));
    p.box(add(center,mul(dir,.116)),[.618,.538,.065],'dark',-44);
    p.box(add(center,mul(dir,.081)),[.58,.48,.01],'pad',-44);
    for(const s of sides){
      const a=p[s]; a.ankle=add(center,[s*.155,0,0]); a.toe=up; a.sole=dir;
      a.knee=joint(a.hip,a.ankle,[s*.29,.72,-.69],.44,.42);
      const base=[s*.248,.045,-.75], foot=[s*.248,.045,.825];
      const rail=add(p.hip,[s*.248,0,0]), high=add(add(rail,mul(dir,1.18)),mul(up,-.284));
      p.bar(base,foot,.038,'dark'); p.bar(base,high,.027);
      p.bar(foot,high,.031,'dark'); p.bar(base,rail,.024);
      grip(s,.424,-.22,.279);
    }
  } else if(is(19,24,27,38)){
    pose(.608,0,id===38?8:-8,id===27?24:70);
    seat(.499,.115,.464);
    if(id!==38)p.box(local(p,0,.299,-.161),[.403,.634,.088],'pad',-8);
    for(const s of sides){
      const a=p[s];
      if(id===38){
        plant(s,.134,0,.424,[0,1,1],32*t);
        const y=a.knee[1]+.111;
        p.box([s*.124,y,.348],[.188,.087,.142]);
        p.bar([s*.124,y+.036,.348],[s*.124,y+.19,.348],.018);
        grip(s,y+.19,.348,.124);
        p.bar([0,.11,-.036],[0,y+.044,.348],.036,'dark');
        rod(y+.044,.348,.184);
      } else {
        grip(s,.563,.163);
        p.bar([s*.24,.557,.105],[s*.185,.448,.108],.019);
        if(id===27){
          const angle=7+t*42;
          a.knee=add(a.hip,[s*.429*sin(angle),-.098,.429*cos(angle)]);
          a.ankle=add(a.knee,[0,-.42,0]); a.toe=[s*sin(angle),0,cos(angle)]; a.sole=[0,-1,0];
          const side=[s*cos(angle),0,-sin(angle)];
          const pad=add(a.knee,mul(side,.113));
          p.bar(add(pad,[0,-.087,0]),add(pad,[0,.087,0]),.052,'pad');
          p.bar([s*.11,.366,0],add(pad,[0,-.126,0]),.023);
        }else{
          const angle=id===19?180-82*t:99+81*t;
          a.knee=add(a.hip,[s*.026,-.098,.428]);
          a.ankle=add(a.knee,rot(angle,.42));
          a.toe=rot(angle-90);
          const pad=add(add(a.knee,rot(angle,.345)),mul(a.toe,id===19 ? .109:-.109));
          p.bar([s*.25,pad[1],pad[2]],[s*.018,pad[1],pad[2]],.065,'pad');
          if(s<0){
            p.bar([-.255,a.knee[1],a.knee[2]],[-.255,pad[1],pad[2]],.026);
            p.bar([-.255,a.knee[1],a.knee[2]],[0,.264,.15],.024,'dark');
            if(id===24)rod(.661,.308,.203,.062,'pad');
          }
        }
      }
    }
  } else if(id===22){
    pose(.616,0,90,69);
    seat(.5,.157,.995);
    for(const s of sides){
      const a=p[s],angle=-87+101*t;
      a.knee=add(a.hip,[s*.024,-.046,-.437]);
      a.ankle=add(a.knee,rot(angle,.42)); a.toe=rot(angle-90);
      const pad=add(add(a.knee,rot(angle,.336)),mul(a.toe,-.114));
      p.bar([s*.228,pad[1],pad[2]],[s*.027,pad[1],pad[2]],.061,'pad');
      if(s<0){
        p.bar([-.245,a.knee[1],a.knee[2]],[-.245,pad[1],pad[2]],.023);
        p.bar([-.245,a.knee[1],a.knee[2]],[0,.276,-.072],.025);
      }
      grip(s,.418,.81,.244);
      p.bar([s*.244,.418,.776],[s*.176,.445,.541],.022);
    }
  } else if(id===28){
    pose(.929,0,28,76);
    plant(-1,.113,0,0);
    const a=p[1], angle=183+33*t;
    a.knee=add(a.hip,rot(angle,.44)); a.ankle=add(a.knee,rot(angle+13,.42));
    a.toe=rot(90+32*t);
    const cuff=mix(a.ankle,a.knee,.13);
    p.bar(mix(a.ankle,a.knee,.055),mix(a.ankle,a.knee,.203),.054,'gold');
    p.bar(cuff,[.096,.126,.807],.008,'cable');
    p.box([0,.854,.854],[.195,1.708,.11],'dark');
    rod(1.222,.773,.302,.024);
    for(const s of sides)reach(s,[s*.223,1.222,.773]);
  } else if(is(37,39,62,87)){
    const h=id===37 ? .119:0, tilt=32*t;
    pose(h+.859+.08*cos(tilt)+.19*sin(tilt),.19*(1-cos(tilt))+.08*sin(tilt),2,71);
    for(const s of sides){
      const a=p[s];
      if(id===39&&s<0){
        a.knee=add(a.hip,rot(177,.44)); a.ankle=add(a.knee,rot(214,.42)); a.toe=rot(107);
        p.bar([-.302,.034,.371],[-.302,1.184,.371],.027);
        reach(s,[-.302,1.184,.371]);
      }else plant(s,.11,h,0,f,tilt);
      if(id===37){
        if(s===1)shelf(h,.145);
        const y=a.shoulder[1]+.129;
        p.box([s*.177,y,a.shoulder[2]],[.141,.095,.301]);
        p.bar([s*.177,y,a.shoulder[2]],[s*.177,y,.4],.023);
        p.bar([s*.177,.023,.4],[s*.177,1.96,.4],.026);
        p.bar([s*.177,y,.274],[s*.177,y-.269,.274],.018,'gold');
        reach(s,[s*.177,y-.17,.274],[s*.55,-.92,0]);
      } else if(id===62)weight(s);
      else if(id===87)reach(s,local(p,s*.078,.412,.19),[s*.45,-1,0]);
    }
  } else {
    const bench=is(26,57,82), slider=id===79, one=is(80,82), db=is(57,58);
    const shoulder=bench ? .51:.122;
    const lean=bench?-54-36*t:slider?-99-23*t:-90-33*t;
    pose(shoulder-.535*cos(lean),-.535*sin(lean),lean,73);
    if(bench)seat(.387,-.113,.292,.77);
    else{p.head=[0,.126,-.172];p.neck=[0,.139,-.066];}
    for(const s of sides){
      const a=p[s];
      if(one&&s<0){
        a.knee=add(a.hip,rot(17,.44)); a.ankle=add(a.knee,rot(107,.42)); a.toe=rot(17);
      }else{
        plant(s,id===78 ? .239:.122,slider ? .034:0,bench ? .971:slider?1.375-.487*t:id===56?1.085:.892,[id===78?s*.19:0,1,0]);
        if(slider){
          a.toe=rot(51);
          p.box([s*.122,.011,a.ankle[2]],[.119,.02,.159],'gold');
        }
      }
      if(db||bench)reach(s,add(p.hip,[s*.114,db ? .151:.092,.006]),[s*.55,-1,0]);
      else{
        a.elbow=[s*.268,.062,.297]; a.hand=[s*.309,.048,.611];
      }
    }
    if(db){
      const y=p.hip[1]+.15,z=p.hip[2];
      rod(y,z,.229,.025);
      for(const s of sides)p.bar([s*.16,y,z],[s*.237,y,z],.103,'gold');
    }
  }
  return p;
}

function floor(id,t,alt){
  // y é a altura de contato. As mãos e os apoios permanecem fixos durante a repetição.
  const sides=[-1,1];
  const platform=(z,h,w)=>{
    p.box([0,h-.043,z],[w,.086,.396],'pad');
    for(const s of sides) p.box([s*(w/2-.065),(h-.086)/2,z],[.07,h-.086,.33],'dark');
  };
  const instep=a=>{a.toe=[0,0,-1];a.sole=[0,1,0];};
  let p;
  if([6,40,64,65,66,67,85].includes(id)){
    const hold=id===40,kneel=id===85,wide=id===65;
    const top=id===64 ? .386:0,base=id===66 ? .302:0;
    const width=wide ? .405:kneel ? .142:.253;
    const y0=kneel ? .074:base+.197;
    const reach=kneel ? .975:1.395;
    const start=top+.049+Math.sqrt(.625**2-(width-.209)**2-.082**2);
    const phase=id===67?1-(1-Math.min(t/.83,1))**1.16:t;
    const end=top+(id===64 ? .267:kneel ? .232:.21);
    const y=hold ? .364+.004*t:lerp(start,end,phase);
    const lean=Math.acos((y-y0)/reach)*180/Math.PI;
    const wristZ=Math.sqrt(reach**2-(start-y0)**2)-.082;
    p=body(add([0,y0,0],rot(lean,kneel ? .44:.86)),lean);
    p.yaw=wide?36:kneel?56:hold?79:64;
    p.pitch=wide?34:kneel?21:13;
    if(top) platform(wristZ,top,.74);
    if(base) platform(-.07,base,.61);
    for(const s of sides){
      const a=p[s];
      if(kneel) {
        a.knee=[s*.096,y0,0];a.ankle=[s*.096,.08,-.42];
        instep(a);
      } else {
        a.ankle=[s*.096,y0,0];a.knee=add(a.ankle,rot(lean,.42));
        a.toe=rot(174);
      }
      if(hold){
        a.elbow=add(a.shoulder,[0,-.31,0]);
        a.hand=add(a.elbow,[-.042*s,-.004,.317]);
      } else {
        a.hand=[width*s,top+.049,wristZ];
        a.elbow=joint(a.shoulder,a.hand,[s*(wide?1.42:kneel ? .17:.56),0,-1]);
      }
    }
    return p;
  }
  if(id===71){
    const z=.29+.281*t;
    const y=.135+Math.sqrt((.83-.01*t)**2-z*z);
    p=body([0,y,z],120+20*t);p.yaw=73;p.pitch=12;
    for(const s of sides){
      const a=p[s];
      a.hand=[.244*s,.049,.779];
      a.ankle=[.12*s,.135,0];a.toe=rot(108);
      a.knee=joint(a.hip,a.ankle,[0,0,1],.44,.42);
      a.elbow=joint(a.shoulder,a.hand,[s*.58,0,-1]);
    }
    return p;
  }
  if(id===41||id===43||id===63){
    const reverse=id===63,dead=id===43;
    p=body([0,.128+(reverse ? .102*t:0),reverse?-.01*t:0],-90+(reverse?-11:dead?0:21)*t);
    p.yaw=dead?65:103;p.pitch=dead?19:14;
    if(reverse){
      p.neck[1]=.134;p.head[1]=.139;
    }
    for(const s of sides){
      const a=p[s];
      if(dead){
        // Um braço e a perna oposta se estendem enquanto os demais mantêm a posição.
        const leg=s===(alt?-1:1)?t:0,arm=t-leg;
        a.elbow=add(a.shoulder,rot(-85*arm,.31));
        a.hand=add(a.elbow,rot(-88*arm,.32));
        a.knee=add(a.hip,rot(81*leg,.44));
        a.ankle=add(a.knee,rot(90+2*leg,.42));a.toe=rot(4*leg);
      } else if(reverse){
        a.knee=add(a.hip,rot(-33*t,.44));
        a.ankle=add(a.knee,rot(90-33*t,.42));a.toe=rot(-33*t);
        a.hand=[.362*s,.049,.038];
        a.elbow=joint(a.shoulder,a.hand,[s,-.02,0]);
      } else {
        a.ankle=[.124*s,.08,.633];
        a.knee=joint(a.hip,a.ankle,[0,1,0],.44,.42);
        a.elbow=add(a.shoulder,rot(82-8*t,.31));
        a.hand=add(a.elbow,rot(77-4*t,.32));
      }
    }
    return p;
  }
  if(id===42){
    // Corda na polia alta. Quadril estável, tórax e cabeça acompanham a flexão.
    p=body([0,.474,-.18],29+38*t);p.yaw=75;p.pitch=11;
    const curve=p.lean+23*t;
    p.neck=add(p.chest,rot(curve,.17));p.head=add(p.neck,rot(curve+16,.132));
    const hook=[0,1.86,.92],knot=add(p.head,[0,.192,.027]);
    p.box([0,.94,1.017],[.118,1.88,.11],'dark');
    p.box([0,.035,.90],[.48,.07,.42],'steel');
    p.bar([-.08,1.86,.92],[.08,1.86,.92],.071,'steel');
    p.bar(hook,knot,.009,'cable');
    for(const s of sides){
      const a=p[s];
      a.knee=[s*.096,.073,.001];a.ankle=[s*.096,.08,-.419];instep(a);
      a.shoulder=add(p.neck,[s*.209,-.055*cos(curve),-.055*sin(curve)]);
      a.hand=add(p.head,[s*.14,-.012,.035]);
      a.elbow=joint(a.shoulder,a.hand,[s*.19,-sin(curve),cos(curve)]);
      p.bar(knot,a.hand,.018,'gold');
    }
    return p;
  }
  if(id===69||id===72||id===73){
    const extend=id===69;
    p=body([0,.132,0],90-(extend?12*t:0));
    p.head[1]+=.023;p.yaw=extend?71:149;p.pitch=extend?11:50;
    for(const s of sides){
      const a=p[s];
      a.knee=[s*.096,.077,-.4365];a.ankle=[s*.096,.08,-.8565];instep(a);
      if(extend){
        a.elbow=add(a.shoulder,rot(266-9*t,.31));
        a.hand=add(a.elbow,rot(269-11*t,.32));
      }else{
        const d=-.081+.194*t, horizontal=Math.sqrt(.63**2-d*d);
        const angle=id===72?45:0;
        const v=[s*cos(angle)*horizontal,d,sin(angle)*horizontal];
        a.elbow=add(a.shoulder,mul(v,.31/.63));a.hand=add(a.shoulder,v);
      }
    }
    return p;
  }
  if(id===68){
    p=body([0,.94,0],0);p.yaw=27;p.pitch=10;
    for(const s of sides){
      const a=p[s];
      a.hand=[s*.29,1.393+.007*t,.334];
      a.elbow=joint(a.shoulder,a.hand,[s,-.45,0]);
      const end=add(a.hand,[s*.04,0,0]);
      p.bar(a.hand,end,.021,'gold');
      p.bar(end,add(end,[s*.012,-.136,0]),.022,'gold');
    }
    p.bar(p[-1].hand,p[1].hand,.021,'gold');
    return p;
  }
  // Remada isométrica em pé, com as alças presas à estrutura diante do atleta.
  const lean=-22;
  p=body(add([0,.08,.34],rot(lean,.86)),lean);p.yaw=63;p.pitch=12;
  p.box([0,.79,1.006],[.112,1.58,.105],'dark');
  p.box([0,.033,1],[.585,.066,.405],'steel');
  for(const s of sides){
    const a=p[s];
    a.ankle=[s*.096,.08,.34];a.knee=add(a.ankle,rot(lean,.42));
    a.hand=[s*.19,1.164+.004*t,.061];
    a.elbow=joint(a.shoulder,a.hand,[s*.29,-1,-.54]);
    const anchor=[s*.057,1.283,.966];
    p.bar(anchor,a.hand,.012,'cable');
    p.bar(add(a.hand,[0,-.073,0]),add(a.hand,[0,.073,0]),.021,'gold');
  }
  return p;
}

// Braços. Os ângulos dos antebraços usam o eixo vertical como origem.
function arms(id,t,alt) {
  const sides=[-1,1];
  const axis=d=>[0,sin(d),-cos(d)];
  function arc(a,degrees,x=0){
    a.hand=add(add(a.elbow,rot(degrees,Math.sqrt(.32*.32-x*x))),[x,0,0]);
  }
  function bench(p,z,depth){
    p.box([0,.392,z],[.335,.085,depth],'pad');
    p.box([0,.317,z],[.075,.07,depth*.93],'steel');
    for(const s of sides){
      const end=z+s*depth*.36;
      p.box([0,.17,end],[.075,.28,.07],'steel');
      p.box([0,.03,end],[.485,.06,.08],'dark');
    }
  }
  function pulley(p,anchor,grip,source,rope=false){
    const [,y,z]=anchor, sign=Math.sign(z), base=z+sign*.105;
    const direction=unit(sub(anchor,grip));
    const shift=rope?Math.sqrt(.307**2-grip[0]**2):(id===35 ? .10:0);
    const hub=add([0,grip[1],grip[2]],mul(unit([0,direction[1],direction[2]]),shift));
    p.bar(anchor,hub,.007,'cable');
    if(shift) for(const s of sides){
      const hand=p[s].hand, end=add(hand,mul(unit(sub(hand,hub)),.052));
      p.bar(hub,end,rope ? .016:.018,rope?'dark':'steel');
      p.bar(end,add(end,mul(unit(sub(end,hand)),.023)),rope ? .032:.028,'gold');
    }
    p.bar(hub,add(hub,mul(direction,.04)),.023,'gold');
    p.box([0,1.057,base],[.064,2.115,.066],'steel');
    p.box([0,.036,base],[.52,.072,.18],'dark');
    p.bar([0,y,base],anchor,.023,'steel');
    p.bar([-.028,y,z],[.028,y,z],.072,'dark');
    p.bar([-.031,y,z],[.031,y,z],.028,'gold');
    for(const x of [-.105,.105])p.bar([x,.055,base],[x,1.37,base],.012,'steel');
    const h=.245;
    const lift=Math.max(0,len(sub(hub,anchor))-len(sub(source,anchor)));
    for(let i=0;i<4;i++)p.box([0,h+lift*.65+i*.046,base],[.285,.041,.144],i===3?'steel':'dark');
    p.box([0,.144,base],[.282,.139,.14],'dark');
  }
  if(id===59){
    const p=body([0,.532,0],42);
    p.yaw=24;p.pitch=14;
    bench(p,-.17,.66);
    for(const s of sides){
      const a=p[s];
      a.knee=[s*.322,.5,.376];
      a.ankle=[s*.337,.08,.395];
      a.toe=[s*.33,0,.944];a.sole=[0,-1,0];
    }
    const a=p[1],b=p[-1],d=lerp(165,44,t);
    a.elbow=add(a.shoulder,[-.019,-.309,.008]);
    a.hand=add(a.elbow,[-.18*sin(d),.32*cos(d),.2646*sin(d)]);
    a.db=[.827,0,.562];a.dbSize=.8;
    b.hand=[-.293,.601,.32];
    b.elbow=joint(b.shoulder,b.hand,[-1,-.3,-.4]);
    return p;
  }
  if(id===60){
    const p=body([0,.543,0],-90);
    bench(p,-.345,1.19);p.yaw=116;p.pitch=15;
    const d=lerp(-99,-14,t);
    for(const s of sides){
      const a=p[s];
      a.elbow=add(a.shoulder,rot(-8,.31));
      arc(a,d);
      a.db=axis(d);a.dbSize=.82;
      a.ankle=[s*.244,.08,.44];
      a.knee=joint(a.hip,a.ankle,[s*.24,.45,1],.44,.42);
    }
    return p;
  }
  if(id===83||id===84||id===86){
    const p=body([0,.94,0],0),a=p[1],b=p[-1];
    p.yaw=27;p.pitch=12;
    const angle=id===83?90:id===84?lerp(136,53,t):lerp(55,117,t);
    const dir=d=>[-.54*sin(d),cos(d),.841665*sin(d)];
    a.elbow=add(a.shoulder,[-.023,-.301,.07]);
    a.hand=add(a.elbow,mul(dir(angle),.32));
    // A outra mão acompanha o punho no lado oposto ao movimento.
    b.hand=add(mix(a.elbow,a.hand,.815),mul(dir(angle-90),id===86?-.07:.07));
    b.elbow=joint(b.shoulder,b.hand,[-.76,-.85,.42]);
    if(id===83)p.chest=add(p.chest,[0,.004*t,.003*t]);
    return p;
  }
  if(id===34||id===36||id===61){
    const cable=id===34,both=id!==61;
    const p=body([0,.919,0],cable?9:0);
    p.yaw=cable?64:72;p.pitch=7;
    const d=lerp(cable?-88:-90,cable?4:-6,t);
    for(const s of sides){
      const a=p[s];
      a.ankle=[s*.129,.08,s*.168];
      a.knee=joint(a.hip,a.ankle,[0,0,1],.44,.42);
      if(!both&&s<0)continue;
      const x=cable ? .17:both ? .165:.208;
      a.elbow=add(a.shoulder,[s*(x-.209),.306,.022]);
      arc(a,d,s*(cable ? .098-x:both ? .038-x:0));
      if(!both){a.db=axis(d);a.dbSize=.81;}
    }
    const h=p[1].hand;
    if(cable) pulley(p,[0,.16,-1.12],h,[0,1.52,-.328],true);
    else if(both){
      const point=offset=>[0,h[1]+offset,h[2]];
      p.bar(point(-.189),point(.095),.018,'steel');
      for(const y of [-.175,.066]){
        p.bar(point(y-.024),point(y+.024),.085,'dark');
        p.bar(point(y-.005),point(y+.005),.086,'gold');
      }
    }
    return p;
  }
  if(id===33||id===35){
    const p=body([0,.94,0],10),rope=id===33;
    p.yaw=rope?49:57;
    const d=lerp(86,169,t),gap=rope?lerp(.085,.264,t*t):.14;
    for(const s of sides){
      const a=p[s];
      a.elbow=add(a.shoulder,[s*.012,-.307,.041]);
      arc(a,d,s*(gap-.221));
    }
    pulley(p,[0,2.018,.818],p[1].hand,rope?[0,1.45,.545]:[0,1.276,.490],rope);
    return p;
  }
  const p=body([0,.94,0],0),db=id===30||id===31;
  p.yaw=id===29?38:id===32?54:46;
  for(const s of sides){
    const a=p[s],phase=id===30&&s!==(alt?-1:1)?0:t;
    a.elbow=add(a.shoulder,[s*(db ? .055:.019),db?-.304:-.307,db ? .012:.04]);
    const d=lerp(db?174:156,id===31?45:39,phase);
    arc(a,d);
    if(db){
      const sup=id===30?Math.min(1,phase*1.65)*90:0;
      a.db=add(mul(axis(d),cos(sup)),[s*sin(sup),0,0]);
      a.dbSize=.855;
    }
  }
  const [,y,z]=p[1].hand;
  if(id===29){
    const a=axis(lerp(156,39,t));
    for(const s of sides){
      const point=(x,r=0)=>add([s*x,y,z],mul(a,r));
      const bend=[point(0,.026),point(.126,-.029),point(.176,-.029),point(.28,.029),point(.336,0),point(.532)];
      for(let i=1;i<bend.length;i++)p.bar(bend[i-1],bend[i],.015,i===3?'gold':'steel');
      p.bar(point(.36),point(.407),.106,'dark');
      p.bar(point(.407),point(.414),.104,'gold');
      p.bar(point(.414),point(.447),.096,'dark');
    }
  }
  if(id===32){
    p.bar([-.34,y,z],[.34,y,z],.017,'steel');
    for(const s of sides)p.bar([s*.163,y,z],[s*.299,y,z],.019,'gold');
    pulley(p,[0,.169,.795],[0,y,z],[0,.876,.17]);
  }
  return p;
}

/* Rasterizador local. Projeção ortográfica com profundidade, iluminação por vértice
   e malhas de revolução. Funciona sem WebGL e sem bibliotecas externas. */
const colors={
 porcelain:[236,226,204], white:[245,243,230], cloth:[76,85,96], suit:[54,62,73],
 trim:[33,39,45], gold:[243,179,73], steel:[136,148,160], pad:[72,91,96],
 cable:[205,193,164],dark:[63,69,77],sole:[211,205,193]
};
const ringN=16;
const circle=Array.from({length:ringN},(_,i)=>[cos(i*360/ringN),sin(i*360/ringN)]);
function camera(yaw,pitch){
 const x=[cos(yaw),0,-sin(yaw)], z=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
 return {x,y:cross(z,x),z};
}
function extent(frames,cam,w,h){
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 function include(v,d){
   const x=dot(v,cam.x),y=dot(v,cam.y);
   x0=Math.min(x0,x-d);x1=Math.max(x1,x+d);y0=Math.min(y0,y-d);y1=Math.max(y1,y+d);
 }
 for(const p of frames){
   include(p.head,.143);include(p.hip,.15);
   for(const s of [-1,1]){
     const a=p[s];
     include(a.hand,a.db ? .18 : .068);include(a.shoulder,.09);include(a.elbow,.06);
     include(a.knee,.09);include(a.ankle,.11);include(add(a.ankle,mul(a.toe||[0,0,1],.165)),.095);
   }
   for(const m of p.props){
     if(m.c){
       const [dx,dy,dz]=m.size.map(n=>n/2);
       for(const s of [-1,1])for(const j of [-1,1])for(const k of [-1,1])
         include(add(add(m.c,[s*dx,0,0]),add(rot(m.angle,j*dy),rot(m.angle+90,k*dz))),0);
     }else{include(m.A,m.r);include(m.B,m.r)}
   }
 }
 const scale=Math.min(w/(x1-x0+.09),h/(y1-y0+.09));
 return {scale,ox:w/2-scale*(x0+x1)/2,oy:h/2+scale*(y0+y1)/2};
}
function scene(canvas,id){
 const ctx=canvas.getContext('2d');
 if(!ctx)return null;
 const stills=[0,.25,.5,.75,1].flatMap(t=>[pose(id,t),...([30,43].includes(id)?[pose(id,t,true)]:[])]);
 const base=stills[0];
 let yaw=base.yaw,pitch=base.pitch,w=0,h=0,pixels,depth,backdrop,frame,cam,scale,ox,oy;
 function fit(){
   const dpr=Math.min(2.5,Math.max(1.8,root.devicePixelRatio||1.6),820/Math.max(1,canvas.clientWidth));
   w=canvas.width=Math.max(1,Math.round(canvas.clientWidth*dpr));
   h=canvas.height=Math.max(1,Math.round(canvas.clientHeight*dpr));
   frame=ctx.createImageData(w,h);pixels=frame.data;depth=new Float32Array(w*h);
   orient(yaw,pitch);
 }
 function orient(y,p){
   yaw=y;pitch=p;cam=camera(y,p);
   ({scale,ox,oy}=extent(stills,cam,w,h));
   const bg=ctx.createRadialGradient(w*.47,h*.48,0,w*.47,h*.48,w*.7);
   bg.addColorStop(0,'#343b40');bg.addColorStop(.58,'#202529');bg.addColorStop(1,'#141719');
   ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
   ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale*sin(pitch));
   ctx.rotate(yaw*rad);
   ctx.lineWidth=1.2/scale;ctx.strokeStyle='rgba(205,218,225,.10)';
   ctx.beginPath();
   for(let i=-12;i<=12;i++){
     ctx.moveTo(i*.24,-3);ctx.lineTo(i*.24,3);ctx.moveTo(-3,i*.24);ctx.lineTo(3,i*.24);
   }
   ctx.stroke();
   ctx.beginPath();ctx.arc(0,0,.94,0,Math.PI*2);ctx.strokeStyle='#e6bd7459';ctx.lineWidth=2/scale;ctx.stroke();
   ctx.beginPath();ctx.arc(0,0,.902,0,Math.PI*2);ctx.strokeStyle='#e6bd7425';ctx.stroke();
   ctx.restore();
   backdrop=ctx.getImageData(0,0,w,h).data;
 }
 function shadow(pt,rx,ry,alpha){
   const x=ox+dot(pt,cam.x)*scale, y=oy-dot(pt,cam.y)*scale;
   const sx=rx*scale,sy=ry*scale;
   for(let j=Math.max(0,Math.floor(y-sy));j<Math.min(h,y+sy);j++){
     const dy=(j-y)/sy;
     for(let i=Math.max(0,Math.floor(x-sx));i<Math.min(w,x+sx);i++){
       const dx=(i-x)/sx,k=1-dx*dx-dy*dy;
       if(k<=0)continue;
       const offset=(j*w+i)*4,a=1-alpha*k*k;
       pixels[offset]*=a;pixels[offset+1]*=a;pixels[offset+2]*=a;
     }
   }
 }
 function vertex(point,normal,material){
   const nx=dot(normal,cam.x),ny=dot(normal,cam.y),nz=dot(normal,cam.z);
   const c=colors[material]||colors.steel;
   const light=Math.max(0,-.53*nx+.69*ny+.48*nz),rim=Math.pow(1-Math.min(1,Math.abs(nz)),3);
   const metal=material==='gold'||material==='steel';
   const value=.44+.64*light+.055*ny;
   const highlight=(metal?90:27)*Math.pow(Math.max(0,-.28*nx+.41*ny+.868*nz),metal?14:9);
   const edge=rim*(.45+Math.max(0,nx*.56+ny*.34));
   return [ox+dot(point,cam.x)*scale,oy-dot(point,cam.y)*scale,dot(point,cam.z),
     c[0]*value+highlight+edge*82,c[1]*value+highlight+edge*81+(1-light)*3,
     c[2]*value+highlight+edge*78+(1-light)*9];
 }
 function tri(a,b,c){
   const x=a[0],y=a[1],bx=b[0]-x,by=b[1]-y,cx=c[0]-x,cy=c[1]-y,area=bx*cy-cx*by;
   if(Math.abs(area)<.001)return;
   const lx=Math.max(0,Math.ceil(Math.min(x,b[0],c[0]))),rx=Math.min(w-1,Math.floor(Math.max(x,b[0],c[0])));
   const ly=Math.max(0,Math.ceil(Math.min(y,b[1],c[1]))),ry=Math.min(h-1,Math.floor(Math.max(y,b[1],c[1])));
   const ux=cy/area,uy=-cx/area,vx=-by/area,vy=bx/area;
   for(let j=ly;j<=ry;j++){
     let u=(lx-x)*ux+(j-y)*uy,v=(lx-x)*vx+(j-y)*vy;
     for(let i=lx,k=j*w+lx;i<=rx;i++,k++,u+=ux,v+=vx){
       if(u<-.00001||v<-.00001||u+v>1.00001)continue;
       const t=1-u-v,z=t*a[2]+u*b[2]+v*c[2];
       if(z<=depth[k])continue;
       depth[k]=z;
       const n=k*4;
       pixels[n]=t*a[3]+u*b[3]+v*c[3];pixels[n+1]=t*a[4]+u*b[4]+v*c[4];pixels[n+2]=t*a[5]+u*b[5]+v*c[5];
     }
   }
 }
 function mesh(a,b,sections,mat,axis=side){
   const dir=sub(b,a),L=len(dir);
   if(L<.00001)return;
   const dy=mul(dir,1/L),dz=unit(cross(Math.abs(dot(dy,axis))>.996?[0,1,0]:axis,dy)),dx=cross(dy,dz);
   let prev=null;
   for(let i=0;i<sections.length;i++){
     const [f,rx,rz=rx,offset=0]=sections[i],point=add(add(a,mul(dir,f)),mul(dz,offset));
     const before=sections[Math.max(0,i-1)],after=sections[Math.min(i+1,sections.length-1)];
     const slope=(before[1]-after[1])/Math.max(.0001,(after[0]-before[0])*L);
     const ring=circle.map(([x,z])=>vertex(add(point,add(mul(dx,x*rx),mul(dz,z*rz))),
       unit(add(add(mul(dx,x),mul(dz,z*rx/(rz||1))),mul(dy,slope))),mat));
     if(prev)for(let j=0;j<ringN;j++){
       const k=(j+1)%ringN;
       tri(prev[j],prev[k],ring[j]);tri(ring[j],prev[k],ring[k]);
     }
     prev=ring;
   }
 }
 function tube(A,B,r,mat){mesh(A,B,[[0,0],[0,r*.89],[.04,r],[.96,r],[1,r*.89],[1,0]],mat)}
 function ball(center,r,mat){
   mesh(add(center,[0,-r,0]),add(center,[0,r,0]),[[0,0],[.07,.5*r],[.25,.866*r],[.5,r],[.75,.866*r],[.93,.5*r],[1,0]],mat);
 }
 function block(m){
   const axes=[side,rot(m.angle),rot(m.angle+90)];
   for(let i=0;i<3;i++)for(const sign of [-1,1]){
     const v=mul(axes[i],sign),o=add(m.c,mul(v,m.size[i]/2)),j=(i+1)%3,k=(i+2)%3;
     const u=mul(axes[j],m.size[j]/2),t=mul(axes[k],m.size[k]/2);
     const pts=[add(o,u),sub(o,u)].flatMap(z=>[vertex(add(z,t),v,m.mat),vertex(sub(z,t),v,m.mat)]);
     tri(pts[0],pts[1],pts[2]);tri(pts[1],pts[2],pts[3]);
   }
 }
 function dumbbell(a){
   const f=unit(a.db),k=a.dbSize||1,pt=d=>add(a.hand,mul(f,k*d));
   tube(pt(-.13),pt(.13),.016*k,'steel');
   for(const s of [-1,1]){
     tube(pt(.072*s),pt(.14*s),.089*k,'dark');tube(pt(.107*s),pt(.119*s),.091*k,'gold');
     tube(pt(.141*s),pt(.145*s),.065*k,'steel');tube(pt(.146*s),pt(.149*s),.046*k,'trim');
     tube(pt(.149*s),pt(.152*s),.017*k,'gold');
   }
 }
 function model(p){
   const C=(x,y,z)=>local(p,x,y,z);
   for(const m of p.props)if(m.c)block(m);else tube(m.A,m.B,m.r,m.mat);
   const breath=id===83?p.chest[1]-p.hip[1]-.42:0;
   mesh(C(0,-.10,0),p.neck,[[0,.07,.06],[.08,.156,.109],[.18,.17,.114],[.33,.14,.097],[.44,.134,.093],[.57,.155,.108],[.72,.181,.124],[.82,.192+breath,.128+breath,.007],[.90,.202,.115],[.94,.205,.093],[.98,.117,.075],[1,.064,.06]],'cloth');
   mesh(C(0,-.11,-.009),C(0,.124,0),[[0,0],[.14,.14,.084],[.45,.178,.125],[.73,.174,.121],[1,.152,.108]],'suit');
   mesh(C(0,.116,0),C(0,.132,0),[[0,.155,.108],[1,.153,.107]],'gold');
   tube(C(0,.536,0),p.head,.06,'porcelain');
   tube(C(0,.58,0),C(0,.593,0),.074,'gold');
   // Cabeça e perfil do rosto. O corpo usa roupa esportiva e superfícies de manequim.
   const headAxis=unit(sub(p.head,p.neck)),tip=add(p.head,mul(headAxis,.121)),jaw=add(p.head,mul(headAxis,-.11));
   mesh(jaw,tip,[[0,.032,.042,.037],[.08,.058,.063,.022],[.26,.075,.087,.007],[.46,.085,.099],[.67,.082,.097],[.81,.067,.072],[.93,.033,.035],[1,0]],'porcelain');
   mesh(add(p.head,mul(headAxis,.021)),tip,[[0,.084,.08,-.021],[.22,.09,.098,-.006],[.54,.083,.094],[.80,.064,.074],[.98,.034,.039],[1.045,0]],'trim');
   ball(add(p.head,mul(p.front,.098)),.014,'porcelain');
   for(const s of [-1,1]){
     const a=p[s],{shoulder:S,elbow:E,hand:H,hip:U,knee:K,ankle:A}=a;
     ball(add(p.head,[s*.081,0,0]),.018,'porcelain');
     ball(S,.080,'cloth');
     mesh(S,E,[[0,.079],[.15,.081],[.33,.067],[.48,.064],[.69,.06],[.90,.046],[1,.044]],'porcelain');
     mesh(S,E,[[0,.081],[.12,.084],[.26,.077],[.33,.071]],'cloth');
     tube(mix(S,E,.32),mix(S,E,.357),.071,'gold');
     ball(E,.045,'porcelain');
     mesh(E,H,[[0,.044],[.15,.054],[.31,.053],[.66,.038],[.81,.031],[1,.032]],'porcelain');
     tube(mix(E,H,.73),mix(E,H,.853),.036,'trim');
     tube(mix(E,H,.79),mix(E,H,.849),.037,'gold');
     if([6,64,65,66,67,71,85].includes(id)){
       mesh(add(H,[0,-.015,-.043]),add(H,[s*.019,-.032,.135]),
         [[0,0],[.15,.037,.034],[.35,.046,.028],[.62,.043,.019],[.90,.035,.013],[1,0]],'porcelain');
       tube(add(H,[0,-.019,0]),add(H,[-s*.047,-.035,.065]),.014,'porcelain');
     }else ball(H,.049,'porcelain');
     if(a.db)dumbbell(a);
     mesh(U,K,[[0,.085],[.24,.096],[.46,.089],[.64,.079],[.9,.056],[1,.054]],'porcelain');
     mesh(U,K,[[-.1,.083],[0,.092],[.18,.105],[.37,.102],[.49,.094]],'suit');
     tube(mix(U,K,.46),mix(U,K,.49),.097,'trim');
     ball(K,.057,'porcelain');
     mesh(K,A,[[0,.053],[.17,.058],[.32,.065],[.46,.059],[.7,.041],[.87,.033],[1,.031]],'porcelain');
     tube(mix(K,A,.76),A,.038,'cloth');tube(mix(K,A,.755),mix(K,A,.795),.04,'gold');
     const D=unit(a.toe||[0,0,1]),V=unit(a.sole||[0,-D[2],D[1]]),X=unit(cross(D,V));
     const boot=(z,y)=>add(A,add(mul(D,z),mul(V,y)));
     mesh(boot(-.064,.062),boot(.193,.062),[[0,0],[.08,.044,.017],[.5,.05,.018],[.78,.055,.018],[.97,.037,.013],[1,0]],'sole',X);
     mesh(boot(-.065,.018),boot(.188,.018),[[0,0],[.06,.043,.046],[.23,.05,.065,-.013],[.5,.051,.042,.004],[.78,.055,.036,.01],[.94,.046,.027,.018],[1,0]],'trim',X);
     tube(add(boot(.025,.01),mul(X,s*.049)),add(boot(.106,.034),mul(X,s*.053)),.007,'gold');
   }
 }
 function draw(t,alt){
   const p=pose(id,t,alt);
   depth.fill(-Infinity);pixels.set(backdrop);
   shadow([p.hip[0],0,p.hip[2]],.99,.18,.40);
   for(const s of [-1,1]){
     const A=p[s].ankle;
     if(A[1]<.36)shadow([A[0],0,A[2]+.05],.27,.067,.76);
   }
   model(p);
   ctx.putImageData(frame,0,0);
 }
 fit();
 return {draw,fit,orient,yaw,pitch};
}
root.LR=root.LR||{};
root.LR.scene=scene;
})(window);
