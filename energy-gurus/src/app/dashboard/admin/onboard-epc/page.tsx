import { EpcOnboardingForm } from "@/components/forms/epc-onboarding-form";
import { EpcTableClient } from "@/components/dashboard/epc-table-client";
import { EpcModerationQueue } from "@/components/dashboard/EpcModerationQueue";
import { getAllEpcInstallers } from "@/lib/actions/admin-epc-actions";
import { getUserRole } from "@/lib/roles";
import { redirect } from "next/navigation";
import { Briefcase, Building2, CheckCircle2, Award, UserPlus, ShieldCheck } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default async function OnboardEpcPage() {
    const role = await getUserRole();
    if (role !== "super-admin" && role !== "admin") {
        redirect("/dashboard");
    }

    const epcInstallers = await getAllEpcInstallers();

    const totalInstallers = epcInstallers.length;
    const verifiedCount = epcInstallers.filter(e => e.isVerified).length;
    const goldCount = epcInstallers.filter(e => e.tier === 'gold').length;
    const silverCount = epcInstallers.filter(e => e.tier === 'silver').length;

    return (
        <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto font-sans">
            {/* Header */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-amber text-navy-deep rounded-2xl flex items-center justify-center shadow-md">
                        <Briefcase className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="font-space-grotesk text-2xl md:text-3xl font-bold tracking-tight text-navy-deep">EPC Installers Hub</h1>
                        <p className="text-slate-custom text-sm mt-0.5">
                            Manage existing onboarded EPC installers (View, Edit, Delete) or register new companies.
                        </p>
                    </div>
                </div>
            </div>

            {/* Bento Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Total Installers */}
                <div className="bg-white border border-line p-5 rounded-2xl shadow-xs relative overflow-hidden group hover:border-navy-deep/50 hover:shadow-sm transition-all duration-200">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-navy-deep" />
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-ibm-plex-mono">Total Installers</span>
                        <div className="p-1.5 rounded-lg bg-paper border border-line/60">
                            <Building2 className="w-4 h-4 text-navy-deep" />
                        </div>
                    </div>
                    <div className="text-3xl font-black text-navy-deep font-space-grotesk tracking-tight">{totalInstallers}</div>
                    <p className="text-[11px] font-medium text-slate-400 font-ibm-plex-mono mt-1">Registered EPC network</p>
                </div>

                {/* Verified Profiles */}
                <div className="bg-white border border-line p-5 rounded-2xl shadow-xs relative overflow-hidden group hover:border-amber/50 hover:shadow-sm transition-all duration-200">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-amber" />
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-ibm-plex-mono">Verified Profiles</span>
                        <div className="p-1.5 rounded-lg bg-amber/10 text-amber">
                            <CheckCircle2 className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="text-3xl font-black text-navy-deep font-space-grotesk tracking-tight">{verifiedCount}</div>
                    <p className="text-[11px] font-medium text-slate-400 font-ibm-plex-mono mt-1">Identity &amp; license confirmed</p>
                </div>

                {/* Gold Tier */}
                <div className="bg-white border border-line p-5 rounded-2xl shadow-xs relative overflow-hidden group hover:border-amber-deep/50 hover:shadow-sm transition-all duration-200">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-amber-deep" />
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-ibm-plex-mono">Gold Tier</span>
                        <div className="p-1.5 rounded-lg bg-amber/10 text-amber-deep">
                            <Award className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="text-3xl font-black text-navy-deep font-space-grotesk tracking-tight">{goldCount}</div>
                    <p className="text-[11px] font-medium text-slate-400 font-ibm-plex-mono mt-1">Top-tier certified contractors</p>
                </div>

                {/* Silver Tier */}
                <div className="bg-white border border-line p-5 rounded-2xl shadow-xs relative overflow-hidden group hover:border-teal/50 hover:shadow-sm transition-all duration-200">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-teal" />
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-ibm-plex-mono">Silver Tier</span>
                        <div className="p-1.5 rounded-lg bg-teal/10 text-teal">
                            <ShieldCheck className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="text-3xl font-black text-navy-deep font-space-grotesk tracking-tight">{silverCount}</div>
                    <p className="text-[11px] font-medium text-slate-400 font-ibm-plex-mono mt-1">Verified regional installers</p>
                </div>
            </div>

            {/* Main Tabs */}
            <Tabs defaultValue="table" className="w-full space-y-6">
                <div className="border-b border-line">
                    <TabsList className="bg-transparent h-auto p-0 gap-6 rounded-none">
                        <TabsTrigger value="table" className="rounded-none border-b-2 border-transparent bg-transparent px-1 pb-3 pt-1 text-xs font-bold text-slate-custom hover:text-navy-deep data-[state=active]:border-amber data-[state=active]:bg-transparent data-[state=active]:text-navy-deep data-[state=active]:shadow-none gap-2">
                            <Building2 className="w-3.5 h-3.5" /> Onboarded Installers <span className="px-1.5 py-0.5 rounded-full bg-paper border border-line text-[10px] font-ibm-plex-mono text-ink-soft">{totalInstallers}</span>
                        </TabsTrigger>
                        <TabsTrigger value="moderation" className="rounded-none border-b-2 border-transparent bg-transparent px-1 pb-3 pt-1 text-xs font-bold text-slate-custom hover:text-navy-deep data-[state=active]:border-amber data-[state=active]:bg-transparent data-[state=active]:text-navy-deep data-[state=active]:shadow-none gap-2">
                            <ShieldCheck className="w-3.5 h-3.5" /> Moderation Queue
                        </TabsTrigger>
                        <TabsTrigger value="onboard" className="rounded-none border-b-2 border-transparent bg-transparent px-1 pb-3 pt-1 text-xs font-bold text-slate-custom hover:text-navy-deep data-[state=active]:border-amber data-[state=active]:bg-transparent data-[state=active]:text-navy-deep data-[state=active]:shadow-none gap-2">
                            <UserPlus className="w-3.5 h-3.5" /> Onboard New EPC
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="table" className="focus:outline-none">
                    <EpcTableClient initialEpcs={epcInstallers} />
                </TabsContent>

                <TabsContent value="moderation" className="focus:outline-none">
                    <EpcModerationQueue epcs={epcInstallers as any} />
                </TabsContent>

                <TabsContent value="onboard" className="focus:outline-none">
                    <EpcOnboardingForm />
                </TabsContent>
            </Tabs>
        </div>
    );
}
