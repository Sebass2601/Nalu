// Where "Ver vista previa del curso" leads: straight into the first lesson of
// the course marked "Vista previa" (status `preview`), which anyone may watch
// without buying or signing in.
//
// "First" in the order a student meets them — the course's classes in their
// order, and within each, its lessons in theirs — which is the order the
// syllabus on the product page draws them, so the button opens the same lesson
// a reader would find first by scanning that list for the badge.
//
// Null when the course has no preview lesson in what the page shows. The
// button is then left out altogether: a "preview" that opens the course page,
// where every lesson answers with a lock, would promise something the course
// does not offer.

type CourseWithSyllabus = {
    id: string;
    // Already filtered to what the public may see, and already in order.
    courseSections: {
        lessons: { id: string; status: string }[];
    }[];
};

export function coursePreviewHref(course: CourseWithSyllabus) {
    for (const section of course.courseSections) {
        const lesson = section.lessons.find(lesson => lesson.status === "preview");
        if (lesson != null) return `/courses/${course.id}/lessons/${lesson.id}`;
    }
    return null;
}
