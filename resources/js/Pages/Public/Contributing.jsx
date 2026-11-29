import { useTranslation, Trans } from "react-i18next";
import PublicLayout from "@/Layouts/PublicLayout";
import PublicSeo from "@/Components/Public/PublicSeo";
import {
    IconHeart,
    IconGitBranch,
    IconTestPipe,
    IconListCheck,
    IconTerminal2,
    IconArrowRight,
    IconBrandGithub,
    IconShieldCheck,
} from "@tabler/icons-react";

const GITHUB_URL = "https://github.com/aryadwiputra/point-of-sales";

const BRANCHES = ["main", "development", "feature/*", "fix/*", "release/*"];

const codeClass = "font-mono text-primary-600 dark:text-primary-400";

export default function Contributing() {
    const { t } = useTranslation("landing");
    const gitRows = t("pages.contribute.gitRows", { returnObjects: true });
    const checklist = t("pages.contribute.checklist", { returnObjects: true });

    return (
        <PublicLayout active="/kontribusi">
            <PublicSeo
                titleKey="pages.contribute.seoTitle"
                descriptionKey="pages.contribute.seoDesc"
                path="/kontribusi"
            />

            {/* Header */}
            <section className="pt-20 pb-14 px-6 bg-gradient-to-b from-primary-50 dark:from-primary-950/40 to-transparent">
                <div className="max-w-4xl mx-auto text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 text-sm font-medium mb-5 border border-primary-100 dark:border-primary-900">
                        <IconHeart size={16} />
                        {t("pages.contribute.badge")}
                    </div>
                    <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white">
                        {t("pages.contribute.title")}
                    </h1>
                    <p className="mt-5 text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                        {t("pages.contribute.desc")}
                    </p>
                </div>
            </section>

            {/* Git Flow */}
            <section className="pb-16 px-6">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                        <IconGitBranch size={24} className="text-primary-500" />
                        {t("pages.contribute.gitTitle")}
                    </h2>
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-slate-50 dark:bg-slate-800/60 text-left">
                                    <th className="px-5 py-3 font-semibold text-slate-700 dark:text-slate-300">
                                        {t("pages.contribute.tableBranch")}
                                    </th>
                                    <th className="px-5 py-3 font-semibold text-slate-700 dark:text-slate-300">
                                        {t("pages.contribute.tablePurpose")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {gitRows.map((row, idx) => (
                                    <tr key={BRANCHES[idx]}>
                                        <td className={`px-5 py-3 font-mono ${codeClass}`}>
                                            {BRANCHES[idx]}
                                        </td>
                                        <td className="px-5 py-3 text-slate-600 dark:text-slate-400">
                                            {row.desc}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="mt-6 rounded-xl bg-slate-100 dark:bg-slate-800/60 px-5 py-4 text-sm font-mono text-slate-600 dark:text-slate-300 text-center">
                        feature/nama-fitur → development → release/x.y.z → main (tag vX.Y.Z)
                    </div>
                </div>
            </section>

            {/* Setup Dev */}
            <section className="pb-16 px-6">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                        <IconTerminal2 size={24} className="text-primary-500" />
                        {t("pages.contribute.devTitle")}
                    </h2>
                    <div className="bg-slate-900 dark:bg-slate-800 rounded-2xl p-6 overflow-hidden">
                        <pre className="text-sm text-slate-300 font-mono overflow-x-auto leading-relaxed">
                            {t("pages.contribute.setupCommands")}
                        </pre>
                    </div>
                    <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                        <Trans
                            i18nKey="pages.contribute.setupNote"
                            ns="landing"
                            components={{ c: <code className="font-mono" /> }}
                        />
                    </p>
                </div>
            </section>

            {/* Testing */}
            <section className="pb-16 px-6">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                        <IconTestPipe size={24} className="text-primary-500" />
                        {t("pages.contribute.testTitle")}
                    </h2>
                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                            <div className={`font-mono text-sm mb-1 ${codeClass}`}>
                                php artisan test
                            </div>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                {t("pages.contribute.testDesc")}
                            </p>
                        </div>
                        <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                            <div className={`font-mono text-sm mb-1 ${codeClass}`}>
                                vendor/bin/pint
                            </div>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                {t("pages.contribute.pintDesc")}
                            </p>
                        </div>
                    </div>
                    <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                        <Trans
                            i18nKey="pages.contribute.testTip"
                            ns="landing"
                            components={{ c: <code className="font-mono" /> }}
                        />
                    </p>
                </div>
            </section>

            {/* PR Checklist */}
            <section className="pb-16 px-6">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                        <IconListCheck size={24} className="text-primary-500" />
                        {t("pages.contribute.prTitle")}
                    </h2>
                    <ul className="space-y-3">
                        {checklist.map((item) => (
                            <li key={item} className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                                <IconShieldCheck size={20} className="text-emerald-500 mt-0.5 shrink-0" />
                                <span className="text-sm text-slate-700 dark:text-slate-300">{item}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* CTA */}
            <section className="pb-20 px-6">
                <div className="max-w-3xl mx-auto">
                    <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-3xl p-10 text-center text-white">
                        <h2 className="text-2xl md:text-3xl font-bold mb-3">
                            {t("pages.contribute.ctaTitle")}
                        </h2>
                        <p className="opacity-90 mb-7">{t("pages.contribute.ctaDesc")}</p>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                            <a
                                href={`${GITHUB_URL}/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary-600 font-semibold rounded-xl hover:bg-slate-50 transition-colors"
                            >
                                {t("pages.contribute.ctaGood")}
                            </a>
                            <a
                                href={`${GITHUB_URL}/blob/main/CONTRIBUTING.md`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-6 py-3 border border-white/40 text-white font-semibold rounded-xl hover:bg-white/10 transition-colors"
                            >
                                <IconBrandGithub size={18} />
                                {t("pages.contribute.ctaRead")}
                                <IconArrowRight size={16} />
                            </a>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}