import { getGlobalTag } from "@/lib/dataCache";
import { updateTag } from "next/cache";

// One tag for the whole book: every entry is drawn on the same page.
export function getGrimorioGlobalTag() {
    return getGlobalTag("grimorio");
}

export function revalidateGrimorioCache() {
    updateTag(getGrimorioGlobalTag());
}
