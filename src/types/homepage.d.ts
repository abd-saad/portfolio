import { Database } from "./supabase";

export type THomepage = Partial<Database["public"]["Tables"]["home_sections"]["Row"]>;
export type THomepageEnum = Database["public"]["Enums"]["section_name"];

/**
 * A homepage section as visitors see it. "writing" exists only on the site: it
 * stands for the `solutions` and `blog` rows together (src/services/writing.ts).
 */
export type VisibleSection = Omit<THomepage, "section_type"> & { section_type?: THomepageEnum | "writing" };
