import { createCanvasSurface } from "./canvas.js";
import { startLoop } from "./loop.js";

const SPACE_COLOR = "#05060a";

const surface = createCanvasSurface(document.getElementById("space"));

function update() {}

function render() {
  surface.context.fillStyle = SPACE_COLOR;
  surface.context.fillRect(0, 0, surface.width, surface.height);
}

startLoop({ update, render });
