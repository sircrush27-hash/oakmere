const roles=['knight','farmer','lumber','quarry','scribe','merchant','smith','stable','works','idle','old','arms','worker'];
section('people: 13 roles, frame 0'); for(const r of roles) put(personSprite(r,5,0),16,46,r);
section('worker styles x frames'); for(let s=0;s<6;s++) for(let f=0;f<3;f++) put(personSprite('worker',s,f),16,46,'w'+s+'/'+f);

