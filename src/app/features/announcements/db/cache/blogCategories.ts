import { getGlobalTag } from "@/lib/dataCache";
import { updateTag } from "next/cache";
import { getAnnouncementGlobalTag } from "./announcements";

export function getBlogCategoryGlobalTag() {
    return getGlobalTag("blogCategories");
}

// A topic's name is drawn on every article in it, so the articles refresh too.
export function revalidateBlogCategoryCache() {
    updateTag(getBlogCategoryGlobalTag());
    updateTag(getAnnouncementGlobalTag());
}
