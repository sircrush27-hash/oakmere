section('homes + land, summer'); const ids=['cottage','manor','well','farm','lumber','quarry','store','oilpress','mill'];
for(const id of ids) put(buildingSprite(id,{v:.3},1,0),BAX,BAY,id);
section('winter'); for(const id of ids) put(buildingSprite(id,{v:.7},3,0),BAX,BAY,id);
section('autumn mill frames'); for(let f=0;f<3;f++) put(buildingSprite('mill',{v:.3},2,f*3),BAX,BAY,'mill f'+f); put(buildingSprite('cottage',{v:.7},1,0),BAX,BAY,'cottage b');

