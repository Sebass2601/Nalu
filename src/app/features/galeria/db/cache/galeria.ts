import { getGlobalTag } from "@/lib/dataCache";
import { updateTag } from "next/cache";

// One tag for the whole gallery: every painting hangs on the same page.
export function getGaleriaGlobalTag() {
    return getGlobalTag("galeria");
}

export function revalidateGaleriaCache() {
    updateTag(getGaleriaGlobalTag());
}
