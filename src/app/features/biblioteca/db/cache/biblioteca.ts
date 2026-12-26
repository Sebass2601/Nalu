import { getGlobalTag } from "@/lib/dataCache";
import { updateTag } from "next/cache";

// One tag for the whole library: every book is on the same page.
export function getBibliotecaGlobalTag() {
    return getGlobalTag("biblioteca");
}

export function revalidateBibliotecaCache() {
    updateTag(getBibliotecaGlobalTag());
}
