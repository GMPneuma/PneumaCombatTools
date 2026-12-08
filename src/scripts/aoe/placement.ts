import {tokenHUD} from "../hud-v13.js";
import { polygon, type Area, type Point } from "./geometry.js";

/** One document geometry for the native preview and the persistent scene template. */
export function templateData(area:Area,scene:Scene=canvas!.scene!) {
  const scale=Number(scene.grid.size)/Number(scene.grid.distance);
  const origin=area.shape==="square"?{x:area.origin.x-Math.cos(area.direction)*area.length/2,y:area.origin.y-Math.sin(area.direction)*area.length/2}:area.origin;
  return {t:area.shape==="square"?"ray":area.shape,x:origin.x,y:origin.y,
    direction:area.direction*180/Math.PI,distance:area.length/scale,width:area.width/scale,angle:area.angle??45,
    fillColor:"#d44a40",borderColor:"#ffffff",user:game.user!.id};
}
/** Native scene measurement geometry, clipped by Foundry's movement-wall polygon. */
export function clippedPoints(area:Area):number[] {
  let points:number[];
  if(area.shape==="square")points=polygon(area).flatMap(p=>[p.x,p.y]);
  else {
    const d=templateData(area),type=CONFIG.MeasuredTemplate.objectClass;
    const shape=area.shape==="cone"?type.getConeShape(d.distance,d.direction,d.angle)
      :area.shape==="ray"?type.getRayShape(d.distance,d.direction,d.width):type.getCircleShape(d.distance);
    const local=shape instanceof PIXI.Polygon?shape.points
      :Array.from({length:120},(_,i)=>[Math.cos(i*Math.PI/60)*shape.radius,Math.sin(i*Math.PI/60)*shape.radius]).flat();
    points=local.map((n,i)=>n+(i%2?area.origin.y:area.origin.x));
  }
  const shape=new PIXI.Polygon(points);
  const origin=area.shape==="ray"||area.shape==="cone"?{x:area.origin.x+Math.cos(area.direction)*0.1,y:area.origin.y+Math.sin(area.direction)*0.1}:area.wallOrigin??area.origin;
  const movement=CONFIG.Canvas.polygonBackends.move.create(origin,{type:"move",boundaryShapes:[shape]}) as PIXI.Polygon;
  return (CONFIG.Canvas.polygonBackends.sight.create(origin,{type:"sight",boundaryShapes:[movement]}) as PIXI.Polygon).points;
}

/** Polygon/footprint intersection with positive area; touching an edge is not enough. */
function touches(points:number[],box:{x:number;y:number;width:number;height:number}):boolean {
  let poly:Point[]=Array.from({length:points.length/2},(_,i)=>({x:points[2*i]!,y:points[2*i+1]!}));
  for(const [axis,bound,sign] of [["x",box.x,1],["x",box.x+box.width,-1],["y",box.y,1],["y",box.y+box.height,-1]] as const) {
    const out:Point[]=[];
    for(let i=0;i<poly.length;i++) {
      const a=poly[i]!,b=poly[(i+1)%poly.length]!,da=(a[axis]-bound)*sign,db=(b[axis]-bound)*sign;
      if(da>=0)out.push(a);
      if((da>=0)!==(db>=0)){const t=da/(da-db);out.push({x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)});}
    }
    poly=out;
  }
  return Math.abs(poly.reduce((sum,p,i)=>{const q=poly[(i+1)%poly.length]!;return sum+p.x*q.y-q.x*p.y;},0))>0.002;
}
/** Cell selection for both combat highlights and recipients. Coordinates are in scene pixels. */
export function areaGridPositions(area:Area, shape:PIXI.Polygon):Point[] {
  if(!shape.points.length)return [];
  const grid=canvas!.grid!, origin=templateData(area);
  const bounds=shape.getBounds();
  bounds.fit(canvas!.dimensions!.rect);
  bounds.pad(1);
  const [top,left,bottom,right]=grid.getOffsetRange(bounds);
  const positions:Point[]=[];
  for(let i=top;i<bottom;i++)for(let j=left;j<right;j++){
    const offset={i,j},center=grid.getCenterPoint(offset);
    // v13 includes a centered origin and tolerates a one-pixel boundary error.
    let covered=Math.abs(center.x-origin.x)<1 && Math.abs(center.y-origin.y)<1;
    for(let dx=-1;dx<=1&&!covered;dx++)for(let dy=-1;dy<=1&&!covered;dy++)
      covered=shape.contains(center.x+dx,center.y+dy);
    if(covered)positions.push(grid.getTopLeftPoint(offset));
  }
  return positions;
}
export function areaCells(area:Area):number[][] {
  const shape=new PIXI.Polygon(clippedPoints(area));
  if(canvas!.grid!.type===CONST.GRID_TYPES.GRIDLESS)return [shape.points];
  return areaGridPositions(area,shape).map(point=>canvas!.grid!.getVertices(point).flatMap(v=>[v.x,v.y]));
}
function coverageFromCells(cells:number[][]) {
  return (box:{x:number;y:number;width:number;height:number})=>cells.some(p=>touches(p,box));
}
export function areaCoverage(area:Area) {
  return coverageFromCells(areaCells(area));
}

/** Resolve a placed footprint against its own scene, even when the GM is viewing another one. */
export function coveredTokenDocuments(scene:Scene, cells:number[][]):TokenDocument[] {
  const covered = coverageFromCells(cells);
  return scene.tokens.filter(token => {
    const {width, height} = token.getSize();
    return covered({x:token.x, y:token.y, width, height});
  });
}

/** Local preview only: players do not need permission to create scene templates. */
export async function placeArea(make:(point:Point)=>Area, initial:Point, prompt:string,color="#d44a40",allowed?:(point:Point)=>boolean):Promise<Area|null> {
  if(!canvas!.stage || !canvas!.app) throw new Error("Open the attack scene first.");
  await tokenHUD()?.close();
  const stage=canvas!.stage, view=canvas!.app.view as HTMLCanvasElement;
  let point=initial, area=make(initial);
  const document=new CONFIG.MeasuredTemplate.documentClass({hidden:allowed?!allowed(point):false,...templateData(area),fillColor:color,borderColor:color,flags:{"pneuma-combattools":{areaShape:area}}} as never,{parent:canvas!.scene!} as never);
  const preview=new CONFIG.MeasuredTemplate.objectClass(document);
  canvas!.templates!.preview!.addChild(preview);
  const draw=()=>{document.updateSource({hidden:allowed?!allowed(point):false,...templateData(area),fillColor:color,borderColor:color,flags:{"pneuma-combattools":{areaShape:area}}} as never);preview.renderFlags.set({refresh:true});};
  try {await preview.draw();draw();}catch(error){preview.destroy();throw error;}
  const instructions=window.document.createElement("aside");instructions.className="pneuma-panel pneuma-area-placement";
  instructions.setAttribute("role","status");
  const heading=window.document.createElement("strong");heading.textContent="Place area";
  const detail=window.document.createElement("p");detail.textContent=prompt;
  const controls=window.document.createElement("p");controls.className="pneuma-area-placement-controls";
  controls.textContent="Left-click: place • Right-click / Esc: cancel";
  instructions.append(heading,detail,controls);window.document.body.append(instructions);
  return new Promise(resolve=>{
    let done=false;
    const finish=(value:Area|null)=>{if(done)return;done=true;instructions.remove();view.removeEventListener("pointermove",move,true);
      view.removeEventListener("pointerdown",click,true);view.removeEventListener("contextmenu",cancel,true);
      window.removeEventListener("keydown",key,true);Hooks.off("canvasTearDown",teardown);preview.destroy();resolve(value);};
    const move=(event:PointerEvent)=>{const r=view.getBoundingClientRect();
      const p=stage.worldTransform.applyInverse(new PIXI.Point((event.clientX-r.left)*canvas!.app!.screen.width/r.width,(event.clientY-r.top)*canvas!.app!.screen.height/r.height));
      point=p;area=make(p);draw();};
    const click=(event:PointerEvent)=>{event.preventDefault();event.stopImmediatePropagation();if(event.button===0){move(event);if(!allowed||allowed(point))finish(area);}else if(event.button!==2)finish(null);};
    const cancel=(event:Event)=>{event.preventDefault();event.stopImmediatePropagation();finish(null);};
    const key=(event:KeyboardEvent)=>{if(event.key==="Escape")cancel(event);};
    const teardown=Hooks.on("canvasTearDown",()=>finish(null));
    view.addEventListener("pointermove",move,true);view.addEventListener("pointerdown",click,true);
    view.addEventListener("contextmenu",cancel,true);window.addEventListener("keydown",key,true);
  });
}
