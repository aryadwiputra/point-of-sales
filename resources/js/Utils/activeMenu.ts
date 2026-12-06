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