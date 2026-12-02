// How every test script starts its browser, in one place.
//   GPU=1  real graphics chip (Meem's Mac: Metal through ANGLE, the full Chromium build). Much faster:
//          a kids play-through takes about 36 s instead of about 200 s. Sound output is turned off,
//          because Chrome's audio clock can freeze on the Mac and then narration never ends.
//   (unset) software graphics (SwiftShader), for machines with no GPU such as the cloud.
// Use:  const { launch } = require('./launch');  const browser = await launch(['--autoplay-policy=no-user-gesture-required']);
const { chromium } = require('playwright');
const GPU = !!process.env.GPU && process.env.GPU !== '0';
const GL = GPU
  ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-audio-output']
  : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
function launch(extra = [], opts = {}) {
  return chromium.launch({ ...(GPU ? { channel: 'chromium' } : {}), ...opts, args: [...GL, ...extra] });
}
module.exports = { launch, GPU };
