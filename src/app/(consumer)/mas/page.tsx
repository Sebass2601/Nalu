import MultiLayerParallax from "@/components/ui/MultiLayerParallax";
import { SalonHeading } from "@/components/ui/SalonHeading";
import { SALON_ENTRANCES } from "@/components/ui/salonEntrances";
import { Cinzel } from "next/font/google";
import { pageMetadata } from "@/lib/pageMetadata";

const cinzel = Cinzel({ subsets: ["latin"] });

// El Salón del Conocimiento, at /mas (the navbar's "Más"): a study looking out
// through an arch onto the castle valley, with a doorway on each object on the
// table. It was the home page until the castle took `/`.
//
// This page asks the database nothing, which is the point of putting it in front
// of everything else. It is not fully static all the same — the navbar in the
// consumer layout awaits the session, so the route is partially prerendered:
// artwork in the static shell, the bar streamed in after. What it does not do is
// wait on categories the way the castle behind it does.

// Where the lettering hangs in the arch. Centred on the opening, which spans
// x 0.238 to 0.759.
//
// 0.32 is the highest this can sit while still clearing the navbar on the
// layouts that matter, measured with the camera at rest — which is the state the
// page opens in, and the one the clearance is owed to. Panning may still carry
// it behind the bar, and on an ultrawide-but-short window or a phone held
// sideways it does so immediately; that is the trade for lettering this size.
//
// Clearance at rest, block top against the 72px bar: 189px at 1440x900, 152px at
// 1536x864, 184px at 1920x1080, 195px on a portrait phone, 237px at 2560x1440.
const INSCRIPTION_AT = { x: 0.5, y: 0.32 };

// A shade under the castle's 0.86. Five plaques share this scene where Phase 1
// had one, and the lettering above them is what the eye should reach first.
const SALON_BUTTON_SCALE = 0.82;

// See `pageMetadata` for why every public page has to name its own address.
export const metadata = pageMetadata({ path: "/mas", title: "El Salón del Conocimiento" });

export default function Salon() {
  return (
    <main className={cinzel.className}>
      <MultiLayerParallax
        background="/parallax/layer_1_salon.webp"
        foreground="/parallax/layer_2_salon.webp"
        entrances={SALON_ENTRANCES}
        buttonScale={SALON_BUTTON_SCALE}
        inscription={{ node: <SalonHeading />, ...INSCRIPTION_AT }}
      />
    </main>
  );
}
