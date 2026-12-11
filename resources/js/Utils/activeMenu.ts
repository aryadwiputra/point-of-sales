type MenuItem = { href?: string };

export function pathOf(url = ""): string {
    let path = String(url ?? "");

    if (/^https?:\/\//i.test(path)) {
        try {
            path = new URL(path).pathname;
        } catch {
            path = path.replace(/^https?:\/\/[^/]+/i, "");
        }
    }

    path = path.split(/[?#]/)[0];

    if (path.length > 1 && path.endsWith("/")) {
        return path.replace(/\/+$/, "");
    }
    return path || "/";
}

export function matchesHref(path: string, href: string | undefined): boolean {
    const target = pathOf(href);
    if (!target || target === "/") return false;
    if (target === "/dashboard") return path === "/dashboard";
    return path === target || path.startsWith(`${target}/`);
}

export function resolveActiveHref(items: MenuItem[], url: string): string | null {
    const path = pathOf(url);
    let best = null;

    items.forEach((item) => {
        const href = item?.href;
        if (!href || !matchesHref(path, href)) return;
        if (!best || pathOf(href).length > pathOf(best).length) {
            best = href;
        }
    });

    return best;
}

type ContextItem = { title: string; href?: string; permissions?: boolean; subdetails?: ContextItem[] };
type ContextSection = { title: string; details: ContextItem[] };

export function resolveMenuContext(sections: ContextSection[], url: string) {
    const candidates: { section: string; title: string; href: string }[] = [];
    const collect = (items: ContextItem[], section: string) => {
        items.forEach((item) => {
            if (!item.permissions) return;
            if (item.href) candidates.push({ section, title: item.title, href: item.href });
            if (item.subdetails) collect(item.subdetails, section);
        });
    };
    sections.forEach((section) => collect(section.details, section.title));
    const href = resolveActiveHref(candidates, url);
    return candidates.find((item) => item.href === href) ?? null;
}
