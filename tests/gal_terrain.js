section('ground: spring summer autumn winter, water x4, rock'); for(let si=0;si<4;si++) put(groundSprite('grass',si,1,0),66,34,'g'+si); for(let f=0;f<4;f++) put(groundSprite('water',0,1,f),66,34,'w'+f); put(groundSprite('rock',0,1,0),66,34,'rock');
section('shore masks + banks'); for(const m of [1,2,3,6,12,15]) put(shoreSprite(m,0),66,34,'shore'+m); for(const m of [1,3,6,15]) put(bankSprite(m,1),66,34,'bank'+m);
section('roads'); for(const m of [0,1,2,3,5,10,15,6]) put(roadSprite(m),66,34,'m'+m);
section('trees pine, oak, lantern oak x seasons'); for(const k of [0,1,2]) for(let si=0;si<4;si++) put(treeSprite(k,si,1),30,92,k+'/'+si);
section('rocks'); for(let v=0;v<3;v++) put(rockSprite(v),34,46,'r'+v);

