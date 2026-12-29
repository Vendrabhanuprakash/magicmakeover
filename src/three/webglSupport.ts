let cachedWebGLAvailable: boolean | null = null;

/**
 * Safely checks whether WebGL is supported in the current browser/iframe
 * before Three.js calls `new THREE.WebGLRenderer()`.
 */
export function isWebGLAvailable(): boolean {
  if (cachedWebGLAvailable !== null) return cachedWebGLAvailable;
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    cachedWebGLAvailable = false;
    return false;
  }

  try {
    if (!window.WebGLRenderingContext) {
      cachedWebGLAvailable = false;
      return false;
    }

    const canvas = document.createElement('canvas');
    const onCreationError = (e: Event) => {
      e.preventDefault();
    };
    canvas.addEventListener('webglcontextcreationerror', onCreationError, false);

    const attrs: WebGLContextAttributes = {
      antialias: true,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    };

    const gl =
      (canvas.getContext('webgl2', attrs) as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl', attrs) as WebGLRenderingContext | null) ||
      (canvas.getContext('experimental-webgl', attrs) as WebGLRenderingContext | null);

    canvas.removeEventListener('webglcontextcreationerror', onCreationError, false);

    if (!gl) {
      cachedWebGLAvailable = false;
      return false;
    }

    try {
      gl.getExtension?.('WEBGL_lose_context')?.loseContext();
    } catch {
      // Ignore extension errors during cleanup
    }

    cachedWebGLAvailable = true;
    return true;
  } catch {
    cachedWebGLAvailable = false;
    return false;
  }
}

export function resetWebGLSupportCache(): void {
  cachedWebGLAvailable = null;
}
