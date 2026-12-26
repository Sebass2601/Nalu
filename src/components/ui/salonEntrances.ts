import { FREE_COURSE_TITLE } from "@/app/features/courses/lib/freeCourseNames";
import type { Entrance } from "./parallaxEntrances";

// The doorways of /mas. Read by the salon, which hangs them on its painting, and
// by `SalonMenu`, which lists them in the corner of every page: a doorway added
// here appears in both.
//
// One doorway per object on the table, each sitting on the thing that names it.
// The arch itself now carries the lettering instead, which is why the way into
// the courses moved down onto the open book.
//
// That way in now opens the catalogue at /products directly rather than the
// castle: a visitor who has said they want to see the courses is shown the
// courses, not a second picture to pick through first. The castle is still a
// click away from the navbar.
//
// Sobre Nosotros now opens onto the room it names. It used to lead back here for
// want of a page — a plaque that goes nowhere at all is one a visitor presses
// twice before deciding the site is broken — and that stand-in is what
// /sobre-nosotros replaces.
export const SALON_ENTRANCES = [
  // The armillary globe, far left. Set a little right of its centre so the
  // plaque clears the edge of the painting: at this scale it is half a plaque
  // wide from the left border, and the artwork's own edge is the screen's on a
  // desktop.
  { id: "anuncios", label: "Anuncios", href: "/announcements", x: 0.078, y: 0.529 },
  // The pair of closed books, on their spines.
  { id: "sobre-nosotros", label: "Sobre Nosotros", href: "/sobre-nosotros", x: 0.262, y: 0.588 },
  // The gutter of the open book, where the two pages meet. Featured: it is the
  // one doorway on the page that leads to something for sale, so its gold edge
  // glows and a glint crosses it, where the other three stand still.
  { id: "cursos", label: "Explorar los Cursos", href: "/products", x: 0.502, y: 0.592, featured: true },
  // The mug, which opens the grimoire of short free readings.
  { id: "grimorio", label: "Grimorio de Nalu", href: "/grimorio", x: 0.722, y: 0.65 },
  // The crystal cluster. The label is imported rather than written here, so the
  // plaque and the page it opens can never come to disagree about what this
  // thing is called.
  //
  // It used to read "Lecciones semanales gratis" — the longest label on the page,
  // which is why the plaque sits left of the crystal's centre rather than on it.
  // The shorter title has room to spare, so the nudge is now only holding it off
  // the lantern behind the crystal.
  { id: "lecciones", label: FREE_COURSE_TITLE, href: "/clases-gratuitas", x: 0.845, y: 0.591 },
] as const satisfies readonly Entrance[];
