import { asc } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/drizzle/db";
import { CategoryTable } from "@/drizzle/schema";
import { getCategoryGlobalTag } from "../db/cache/categories";
import { CategorySelect } from "./CategorySelect";

// How a visitor moves between categories, and back out to the whole catalogue,
// without going back to the castle: a "Seleccionar categoría" button that opens
// the list. It replaced a sideways-dragged row of plaques on phones (and a
// wrapped row on wide screens), which did not look like something you could
// change.
//
// It fetches its own list rather than taking one as a prop, so dropping it onto
// another page costs a single line.
//
// `current` is the id of the category on screen, or "all" on the full
// catalogue at /products. Category ids are uuids, so "all" can never collide
// with one.
export async function CategoryNav({ current }: { current: string }) {
    const categories = await getCategories();

    // Each category is listed by its description (what it teaches: "Tarot y
    // Runas"), read from the database, falling back to its name while it has
    // none. The catalogue leads the list, then the rest alphabetically by what
    // they show.
    const options = [
        { id: "all", name: "Todos", href: "/products" },
        ...categories
            .map(category => ({
                id: category.id,
                name: category.description?.trim() || category.name,
                href: `/categories/${category.id}`,
            }))
            .sort((a, b) => a.name.localeCompare(b.name, "es")),
    ];

    return (
        <nav aria-label="Categorías" className="mb-8">
            <CategorySelect options={options} current={current} />
        </nav>
    );
}

async function getCategories() {
    "use cache";
    cacheTag(getCategoryGlobalTag());

    return db
        .select({ id: CategoryTable.id, name: CategoryTable.name, description: CategoryTable.description })
        .from(CategoryTable)
        .orderBy(asc(CategoryTable.name));
}
