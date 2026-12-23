const ids=['hall','scribe','market','chapel','tavern','smithy','stable','wainwright','barracks','armory','keep'];
section('civic, craft, trade, horse, guard: summer'); for(const id of ids) put(buildingSprite(id,{v:.3},1,0),BAX,BAY,id);
section('winter'); for(const id of ids) put(buildingSprite(id,{v:.7},3,0),BAX,BAY,id);

