import type { Metadata } from "next";
import { withBasePath } from "../deployment";
import { ConceptExperience } from "./ConceptExperience";

export const metadata: Metadata = {
  title: "AUTOFERMA — Private Selection",
  description: "Интерактивный концепт нового премиального лендинга AUTOFERMA.",
  robots: { index: false, follow: false },
};

export default function ConceptPage() {
  return (
    <ConceptExperience
      modelUrl={withBasePath("/prototype/car-prototype.glb")}
      pathsUrl={withBasePath("/prototype/neon-paths.json")}
      posterUrl={withBasePath("/prototype/neon-reveal-preview.png")}
      dracoPath={`${withBasePath("/draco")}/`}
      materialBaseUrl={withBasePath("/materials")}
      homeUrl={withBasePath("/")}
    />
  );
}
