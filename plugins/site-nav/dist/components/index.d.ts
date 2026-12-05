// Type declarations of the SiteNav component (see index.js).
export interface SiteNavTab {
  /** Text of the tab. */
  label: string
  /** Where the tab leads from the site root: "" (landing page), "folder/" or "page". */
  path: string
}
export declare function SiteNav(options?: { tabs?: SiteNavTab[] }): ((props: any) => any) & { css: string }
