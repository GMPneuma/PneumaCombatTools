export function hudRailRows(hud: HTMLElement): DOMRect[] {
  for (const side of ["right","left"]) {
    const column=hud.querySelector(":scope > .col."+side);
    if (!column) continue;
    const controls=column.querySelectorAll(":scope > button, .control-icon");
    const boxes=Array.from(controls).flatMap(control=>{
      const box=control.getBoundingClientRect();
      return box.width && box.height && getComputedStyle(control).visibility==="visible" ? [box] : [];
    }).sort((a,b)=>a.top-b.top);
    const first=boxes[0];
    if (first) {
      // Pick the vertical rail even when an open HUD panel contains other controls.
      const center=first.left+first.width/2;
      return boxes.filter(box=>Math.abs(box.left+box.width/2-center)<first.width/2);
    }
  }
  return [];
}
