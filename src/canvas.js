export function createCanvasSurface(canvas) {
  const context = canvas.getContext("2d");
  const surface = { canvas, context, width: 0, height: 0, pixelRatio: 1 };

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;
    surface.width = bounds.width;
    surface.height = bounds.height;
    surface.pixelRatio = pixelRatio;
    canvas.width = Math.round(bounds.width * pixelRatio);
    canvas.height = Math.round(bounds.height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  function watchPixelRatio() {
    const query = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    query.addEventListener(
      "change",
      () => {
        resize();
        watchPixelRatio();
      },
      { once: true },
    );
  }

  new ResizeObserver(resize).observe(canvas);
  watchPixelRatio();
  resize();

  return surface;
}
