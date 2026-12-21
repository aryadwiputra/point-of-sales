import { useState } from "react";
import { Link } from "@inertiajs/react";
import { useTranslation } from "react-i18next";
import PublicLayout from "@/Layouts/PublicLayout";
import PublicSeo from "@/Components/Public/PublicSeo";
import {
    IconRoute,
    IconRocket,
    IconSparkles,
    IconArrowRight,
    IconBrandGithub,
    IconCheck,
    IconBulb,
    IconClock,
    IconCircleDashed,
    IconCircleCheck,
    IconChevronDown,
    IconTag,
    IconCalendarRepeat,
} from "@tabler/icons-react";

const GITHUB_URL = "https://github.com/aryadwiputra/point-of-sales";

const RELEASES = [
    { version: "v3.3.0", date: "2026-12-21" },
    { version: "v3.2.0", date: "2026-12-20" },
    { version: "v3.1.2", date: "2026-11-29" },
    { version: "v3.1.1", date: "2026-11-29" },
    { version: "v3.1.0", date: "2026-11-29" },
    { version: "v3.0.3", date: "2026-09-27" },
    { version: "v3.0.2", date: "2026-09-18" },
    { version: "v3.0.1", date: "2026-09-18" },
    { version: "v3.0.0", date: "2026-09-18" },
    { version: "v2.11.0", date: "2026-09-13" },
    { version: "v2.10.6", date: "2026-09-13" },
    { version: "v2.10.5", date: "2026-09-12" },
    { version: "v2.10.4", date: "2026-09-12" },
    { version: "v2.10.3", date: "2026-09-12" },
    { version: "v2.10.2", date: "2026-09-12" },
    { version: "v2.10.1", date: "2026-09-12" },
    { version: "v2.10.0", date: "2026-09-12" },
    { version: "v2.9.0", date: "2026-09-12" },
    { version: "v2.8.0", date: "2026-09-12" },
    { version: "v2.7.0", date: "2026-09-12" },
    { version: "v2.6.0", date: "2026-09-12" },
    { version: "v2.5.0", date: "2026-09-12" },
    { version: "v2.4.0", date: "2026-09-12" },
    { version: "v2.3.1", date: "2026-08" },
    { version: "v2.3", date: "2026" },
    { version: "v2.2", date: "2026" },
    { version: "v2.1", date: "2025" },
    { version: "v2.0", date: "2025" },
];

const STAT_ICONS = [IconTag, IconSparkles, IconCalendarRepeat];

const STAGES = [
    { key: "laneNow", icon: IconClock },
    { key: "laneNext", icon: IconArrowRight },
    { key: "laneLater", icon: IconCircleDashed },
];

const DIRECTION_ICONS = [IconSparkles, IconBulb, IconRocket];

const RAIL_X = "left-[7px] -translate-x-1/2";

function formatDate(value, lang) {
    const locale = lang === "en" ? "en-US" : "id-ID";
    if (/^\d{4}$/.test(value)) return value;
    const [year, month, day] = value.split("-").map(Number);
    const options: Intl.DateTimeFormatOptions = day
        ? { day: "numeric", month: "short", year: "numeric" }
        : { month: "short", year: "numeric" };
    return new Intl.DateTimeFormat(locale, options).format(
        new Date(year, month - 1, day || 1)
    );
}

function formatLongDate(value, lang) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDate(value, lang);
    const locale = lang === "en" ? "en-US" : "id-ID";
    const [year, month, day] = value.split("-").map(Number);
    return new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(new Date(year, month - 1, day));
}

function UpdatedBadge({ label, commit, fallbackDate, lang }) {
    const rawDate = commit?.date ?? fallbackDate;
    const day = String(rawDate).slice(0, 10);
    const Tag = commit?.url ? "a" : "span";
    const linkProps = commit?.url
        ? { href: commit.url, target: "_blank", rel: "noopener noreferrer" }
        : {};

    return (
        <Tag
            {...linkProps}
            title={commit?.sha ? `Commit ${commit.sha}` : undefined}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 ${
                commit?.url
                    ? "transition-colors hover:border-primary-300 hover:text-primary-600 dark:hover:border-primary-700 dark:hover:text-primary-400"
                    : ""
            }`}
        >
            <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-success-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success-500" />
            </span>
            {label}
            <span aria-hidden="true">·</span>
            <time dateTime={rawDate}>{formatLongDate(day, lang)}</time>
            {commit?.short && (
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                    {commit.short}
                </span>
            )}
        </Tag>
    );
}

function ReleaseCard({ meta, tag, items, lang, labels, isLatest }) {
    const [expanded, setExpanded] = useState(false);
    const visible = expanded ? items : items.slice(0, 3);
    const hidden = items.length - visible.length;

    return (
        <article
            className={`rounded-xl border bg-white dark:bg-slate-800/60 p-5 transition-colors ${
                isLatest
                    ? "border-primary-300 dark:border-primary-800"
                    : "border-slate-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-800"
            }`}
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-slate-900 dark:text-white">
                        <IconCircleCheck size={15} className="text-success-500" />
                        {meta.version}
                    </span>
                    {isLatest && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-primary-50 dark:bg-primary-950/60 border border-primary-200 dark:border-primary-900 text-[11px] font-semibold text-primary-700 dark:text-primary-400">
                            {labels.latest}
                        </span>
                    )}
                </div>
                <span className="text-xs text-slate-400">
                    {formatDate(meta.date, lang)}
                </span>
            </div>
            <p className="mt-1 text-sm font-semibold text-primary-600 dark:text-primary-400">
                {tag}
            </p>
            <ul className="mt-3 space-y-1.5">
                {visible.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                        <IconCheck size={14} className="mt-0.5 shrink-0 text-slate-400" />
                        <span className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                            {item}
                        </span>
                    </li>
                ))}
            </ul>
            {items.length > 3 && (
                <button
                    type="button"
                    onClick={() => setExpanded((value) => !value)}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
                >
                    {expanded ? labels.less : labels.more.replace("{{count}}", hidden)}
                    <IconChevronDown
                        size={13}
                        className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                    />
                </button>
            )}
        </article>
    );
}

function StageCard({ stage, items }) {
    const Icon = stage.icon;

    return (
        <li className="relative pl-10">
            <span
                className={`absolute ${RAIL_X} top-6 h-3.5 w-3.5 rounded-full border-2 border-primary-400 bg-white dark:border-primary-700 dark:bg-slate-950`}
            />
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-5">
                <div className="flex items-center gap-3">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950/50 dark:text-primary-400">
                        <Icon size={18} />
                    </span>
                    <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                            {stage.label}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {stage.desc}
                        </p>
                    </div>
                </div>
                <ul className="mt-4 space-y-3">
                    {items.map((item) => (
                        <li key={item.title}>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                    {item.title}
                                </span>
                                <span className="shrink-0 px-2 py-0.5 text-[11px] font-semibold rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                    {item.tag}
                                </span>
                            </div>
                            <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                {item.desc}
                            </p>
                        </li>
                    ))}
                </ul>
            </div>
        </li>
    );
}

export default function Roadmap({ latestCommit = null }) {
    const { t, i18n } = useTranslation("landing");
    const lang = (i18n.language || "id").split("-")[0];
    const releases = t("pages.roadmap.releases", { returnObjects: true }) as { tag: string; items: string[] }[];
    const directions = t("pages.roadmap.directions", { returnObjects: true }) as { title: string; desc: string }[];
    const stats = t("pages.roadmap.stats", { returnObjects: true }) as { label: string; value: string }[];

    const labels = {
        more: t("pages.roadmap.more"),
        less: t("pages.roadmap.less"),
        latest: t("pages.roadmap.latest"),
    };

    const nodes = [];
    let seenYear = null;
    RELEASES.forEach((meta, idx) => {
        const year = meta.date.slice(0, 4);
        if (year !== seenYear) {
            nodes.push({ type: "year", year });
            seenYear = year;
        }
        const release = releases[idx];
        if (release) {
            nodes.push({ type: "release", meta, release, isLatest: idx === 0 });
        }
    });

    return (
        <PublicLayout active="/roadmap">
            <PublicSeo />

            {/* Hero */}
            <section className="pt-20 pb-14 px-6 bg-gradient-to-b from-primary-50 dark:from-primary-950/40 to-transparent">
                <div className="max-w-4xl mx-auto text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 text-sm font-medium mb-5 border border-primary-100 dark:border-primary-900">
                        <IconRoute size={16} />
                        {t("pages.roadmap.badge")}
                    </div>
                    <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white">
                        {t("pages.roadmap.title")}
                    </h1>
                    <p className="mt-5 text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                        {t("pages.roadmap.desc")}
                    </p>

                    <div className="mt-10 max-w-2xl mx-auto">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {stats.map((stat, index) => {
                                const Icon = STAT_ICONS[index] ?? IconTag;
                                const value = stat.value.replace(
                                    "{{count}}",
                                    String(RELEASES.length)
                                );
                                const isNumeric = /^\d/.test(value);
                                return (
                                    <div
                                        key={stat.label}
                                        className="p-5 text-left rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                                    >
                                        <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950/50 dark:text-primary-400">
                                            <Icon size={18} />
                                        </span>
                                        <div
                                            className={`mt-3 font-bold text-slate-900 dark:text-white ${
                                                isNumeric ? "text-2xl" : "text-base leading-tight"
                                            }`}
                                        >
                                            {value}
                                        </div>
                                        <div className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                                            {stat.label}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="mt-5 flex justify-center">
                            <UpdatedBadge
                                label={t("pages.roadmap.updatedLabel")}
                                commit={latestCommit}
                                fallbackDate={RELEASES[0].date}
                                lang={lang}
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Journey: upcoming */}
            <section id="roadmap-lanes" className="scroll-mt-36 px-6 pb-16">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-3">
                        <span className="w-8 h-1 rounded-full bg-gradient-to-r from-primary-500 to-primary-600" />
                        {t("pages.roadmap.now")}
                    </h2>
                    <p className="mb-8 text-slate-600 dark:text-slate-400">
                        {t("pages.roadmap.directionsDesc")}
                    </p>

                    <div className="relative">
                        <span
                            aria-hidden="true"
                            className={`absolute ${RAIL_X} top-0 bottom-0 w-0 border-l-2 border-slate-200 dark:border-slate-800`}
                        />
                        <ul className="space-y-5">
                            {STAGES.map((stage) => (
                                <StageCard
                                    key={stage.key}
                                    stage={{
                                        icon: stage.icon,
                                        label: t(`pages.roadmap.${stage.key}.label`),
                                        desc: t(`pages.roadmap.${stage.key}.desc`),
                                    }}
                                    items={t(`pages.roadmap.${stage.key}.items`, {
                                        returnObjects: true,
                                    }) as string[]}
                                />
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            {/* Journey: shipped */}
            <section id="roadmap-shipped" className="scroll-mt-36 px-6 pb-16">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-3">
                        <span className="w-8 h-1 rounded-full bg-gradient-to-r from-primary-500 to-primary-600" />
                        {t("pages.roadmap.shippedTitle")}
                    </h2>
                    <p className="text-slate-600 dark:text-slate-400">
                        {t("pages.roadmap.shippedDesc")}
                    </p>
                    <a
                        href={`${GITHUB_URL}/blob/main/CHANGELOG.md`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
                    >
                        {t("pages.roadmap.changelog")}
                        <IconArrowRight size={16} />
                    </a>

                    <div className="mt-8 relative">
                        <span
                            aria-hidden="true"
                            className={`absolute ${RAIL_X} top-0 bottom-0 w-px bg-slate-200 dark:bg-slate-800`}
                        />
                        <ol className="space-y-5">
                            {nodes.map((node, idx) => {
                                if (node.type === "year") {
                                    return (
                                        <li
                                            key={`year-${node.year}`}
                                            className={`relative pl-10 ${idx === 0 ? "pt-0" : "pt-4"}`}
                                        >
                                            <span
                                                className={`absolute ${RAIL_X} top-2 h-3 w-3 rounded-full border-2 border-primary-400 bg-white dark:bg-slate-950`}
                                            />
                                            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                                                {node.year}
                                            </span>
                                        </li>
                                    );
                                }

                                return (
                                    <li key={node.meta.version} className="relative pl-10">
                                        <span
                                            className={`absolute ${RAIL_X} top-6 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-slate-950 ${
                                                node.isLatest
                                                    ? "bg-primary-500"
                                                    : "bg-primary-300 dark:bg-primary-800"
                                            }`}
                                        />
                                        <ReleaseCard
                                            meta={node.meta}
                                            tag={node.release.tag}
                                            items={node.release.items}
                                            lang={lang}
                                            labels={labels}
                                            isLatest={node.isLatest}
                                        />
                                    </li>
                                );
                            })}
                        </ol>
                    </div>
                </div>
            </section>

            {/* Directions */}
            <section className="pb-16 px-6">
                <div className="max-w-5xl mx-auto">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-3">
                        <span className="w-8 h-1 rounded-full bg-gradient-to-r from-primary-500 to-primary-600" />
                        {t("pages.roadmap.directionsTitle")}
                    </h2>
                    <p className="mb-8 text-slate-600 dark:text-slate-400">
                        {t("pages.roadmap.directionsDesc")}
                    </p>
                    <div className="grid md:grid-cols-3 gap-5">
                        {directions.map((dir, idx) => {
                            const Icon = DIRECTION_ICONS[idx];
                            return (
                                <div
                                    key={dir.title}
                                    className="p-6 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-800 transition-colors"
                                >
                                    <div className="w-11 h-11 rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950/50 dark:text-primary-400 flex items-center justify-center mb-4">
                                        <Icon size={22} />
                                    </div>
                                    <h3 className="font-semibold text-slate-900 dark:text-white mb-2">
                                        {dir.title}
                                    </h3>
                                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                        {dir.desc}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="pb-20 px-6">
                <div className="max-w-3xl mx-auto">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-8 text-center">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                            {t("pages.roadmap.ctaTitle")}
                        </h2>
                        <p className="text-slate-600 dark:text-slate-400 mb-6">
                            {t("pages.roadmap.ctaDesc")}
                        </p>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                            <a
                                href={`${GITHUB_URL}/issues`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold rounded-xl hover:from-primary-600 hover:to-primary-700 transition-all"
                            >
                                <IconBrandGithub size={18} />
                                {t("pages.roadmap.ctaIssue")}
                            </a>
                            <Link
                                href="/kontribusi"
                                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-primary-300 transition-colors"
                            >
                                {t("pages.roadmap.ctaContribute")}
                                <IconArrowRight size={16} />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}