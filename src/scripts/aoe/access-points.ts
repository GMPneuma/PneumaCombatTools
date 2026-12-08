/** SceneTools AP markers are scene controls, regardless of their Actor type. */
export function isAccessPoint(token: TokenDocument): boolean {
  const marked = (doc: object | null | undefined) => !!doc && ["pneuma-nettools","pneuma-scenetools"].some(id=>foundry.utils.getProperty(doc, "flags."+id+".accessPoint")===true);
  return marked(token) || !!(token.actor && ["pneuma-nettools","pneuma-scenetools"].some(id=>foundry.utils.getProperty(token.actor!, "flags."+id+".templateType"))) || marked(token.actor?.prototypeToken);
}
