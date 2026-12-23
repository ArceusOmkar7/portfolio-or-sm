// Rebuilds src/vendor/{gsap,three}.js. Only needed to upgrade a library or use more of Three.js; the site build doesn't run it.
//   node tools/vendor.mjs   (needs npm and a network connection; installs into a temporary folder)
import { execSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const VERSIONS = "gsap@3.13.0 three@0.170.0 esbuild@0.25"
const entries = {
  gsap: `export { gsap } from "gsap"
export { ScrollTrigger } from "gsap/ScrollTrigger"`,
  // Name what the scenes import: esbuild leaves the rest of Three.js out.
  three: `export { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Vector3, Quaternion, Matrix4, Euler, Color, Box3,
  SphereGeometry, BoxGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, CircleGeometry, TubeGeometry, PlaneGeometry, BufferGeometry, BufferAttribute, CatmullRomCurve3, Shape,
  MeshToonMaterial, MeshBasicMaterial, CanvasTexture, DataTexture, RedFormat, NearestFilter, SRGBColorSpace, BackSide, DoubleSide,
  HemisphereLight, DirectionalLight } from "three"`,
}
const dir = mkdtempSync(join(tmpdir(), "vendor-"))
try {
  writeFileSync(join(dir, "package.json"), "{}")
  execSync(`npm install --no-audit --no-fund ${VERSIONS}`, { cwd: dir, stdio: "inherit" })
  for (const [name, code] of Object.entries(entries)) {
    writeFileSync(join(dir, `${name}.js`), code)
    const out = fileURLToPath(new URL(`../src/vendor/${name}.js`, import.meta.url))
    execSync(`npx esbuild ${name}.js --bundle --minify --format=esm --legal-comments=inline --outfile="${out}"`, { cwd: dir, stdio: "inherit" })
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
