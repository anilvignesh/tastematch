import { DotLottieReact, setWasmUrl } from '@lottiefiles/dotlottie-react';
// Served locally (copied from @lottiefiles/dotlottie-web) so the app makes no CDN call.
setWasmUrl('/lottie/dotlottie-player.wasm');

/** Steaming bowl (our own Lottie file, public/lottie/cooking.json) played with dotLottie. */
export function Cooking({ size = 56 }: { size?: number }) {
  const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return <DotLottieReact src="/lottie/cooking.json" loop autoplay={!still} style={{ width: size, height: size }} aria-hidden="true" />;
}
