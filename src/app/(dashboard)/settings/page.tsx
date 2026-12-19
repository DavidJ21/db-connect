import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { syncShopify } from "@/lib/connectors/shopify";
import { syncMeta } from "@/lib/connectors/meta";
import { syncEventbrite } from "@/lib/connectors/eventbrite";

const ACCENT = "#4F46E5";

const platformDefs = [
  { key: "SHOPIFY" as const, slug: "shopify", name: "Shopify", desc: "Sync orders and revenue", letter: "S", bg: "#95BF47", mk: "#fff", needsDomain: true, disabled: false },
  { key: "META" as const, slug: "meta", name: "Meta Ads", desc: "Sync ad spend from Facebook & Instagram", letter: "M", bg: "#0866FF", mk: "#fff", needsDomain: false, disabled: !process.env.META_APP_ID },
  { key: "EVENTBRITE" as const, slug: "eventbrite", name: "Eventbrite", desc: "Sync ticket sales as revenue", letter: "E", bg: "#EDEDEA", mk: "#A1A1AA", needsDomain: false, disabled: !process.env.EVENTBRITE_CLIENT_ID },
];

export default async function SettingsPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const [config, tokens] = await Promise.all([
    db.costConfig.findFirst({ where: { accountId: userId } }),
    db.connectedAccountToken.findMany({
      where: { accountId: userId },
      select: { platform: true, shopDomain: true, updatedAt: true },
    }),
  ]);

  const connectedMap = Object.fromEntries(tokens.map((t) => [t.platform, t]));

  async function updateCosts(formData: FormData) {
    "use server";
    const { userId: uid } = await auth();
    if (!uid) return;
    const data = {
      shippingPerOrder: parseFloat(formData.get("shippingPerOrder") as string) || 0,
      paymentProcessorPct: (parseFloat(formData.get("paymentProcessorPct") as string) || 0) / 100,
      paymentProcessorFixed: parseFloat(formData.get("paymentProcessorFixed") as string) || 0,
      otherCostsPct: (parseFloat(formData.get("otherCostsPct") as string) || 0) / 100,
    };
    const existing = await db.costConfig.findFirst({ where: { accountId: uid } });
    if (existing) {
      await db.costConfig.update({ where: { accountId: uid }, data });
    } else {
      await db.costConfig.create({ data: { accountId: uid, ...data } });
    }
    revalidatePath("/dashboard");
    revalidatePath("/settings");
  }

  async function disconnect(formData: FormData) {
    "use server";
    const { userId: uid } = await auth();
    if (!uid) return;
    const platform = formData.get("platform") as "SHOPIFY" | "META" | "EVENTBRITE";
    await db.connectedAccountToken.delete({ where: { accountId_platform: { accountId: uid, platform } } }).catch(() => null);
    revalidatePath("/settings");
  }

  async function syncNow(formData: FormData) {
    "use server";
    const { userId: uid } = await auth();
    if (!uid) return;
    const platform = formData.get("platform") as string;
    if (platform === "shopify") await syncShopify(uid);
    else if (platform === "meta") await syncMeta(uid);
    else if (platform === "eventbrite") await syncEventbrite(uid);
    revalidatePath("/settings");
    revalidatePath("/dashboard");
  }

  const costFields = [
    { name: "shippingPerOrder", label: "Shipping cost per order", prefix: "$", suffix: "", value: Number(config?.shippingPerOrder ?? 0).toFixed(2), step: "0.01" },
    { name: "paymentProcessorPct", label: "Payment processor fee", prefix: "", suffix: "%", value: (Number(config?.paymentProcessorPct ?? 0.029) * 100).toFixed(2), step: "0.01" },
    { name: "paymentProcessorFixed", label: "Processor fixed fee", prefix: "$", suffix: "", value: Number(config?.paymentProcessorFixed ?? 0.3).toFixed(2), step: "0.01" },
    { name: "otherCostsPct", label: "Other costs", prefix: "", suffix: "% rev", value: (Number(config?.otherCostsPct ?? 0) * 100).toFixed(2), step: "0.1" },
  ];

  const connBtn = "h-[34px] px-[14px] rounded-[9px] border bg-white text-[12.5px] font-semibold text-[#52525B] cursor-pointer";
  const primBtn = `h-[34px] px-4 rounded-[9px] border-none text-[12.5px] font-semibold text-white cursor-pointer`;

  return (
    <div className="max-w-[760px] px-[34px] pb-12 pt-[26px]">
      <header className="mb-6">
        <h1 className="text-[26px] font-bold tracking-tight">Settings</h1>
        <p className="mt-1.5 text-[13.5px] text-[#A1A1AA]">Manage connected platforms and the cost assumptions behind your profit.</p>
      </header>

      {/* Connected Platforms */}
      <div className="mb-[18px] rounded-[18px] border bg-white p-[22px_24px]" style={{ borderColor: "#E7E7E3", boxShadow: "0 1px 2px rgba(24,24,27,.04)" }}>
        <h2 className="text-[15.5px] font-bold tracking-tight">Connected platforms</h2>
        <p className="mb-4 mt-[5px] text-[12.5px] text-[#A1A1AA]">Connect your store, ad accounts, and ticketing platforms.</p>
        <div className="flex flex-col gap-[10px]">
          {platformDefs.map((p) => {
            const token = connectedMap[p.key];
            const isConnected = !!token;
            return (
              <div key={p.key} className="flex items-center gap-[14px] rounded-[13px] border p-[15px_16px]" style={{ borderColor: "#ECECE9" }}>
                <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] text-base font-bold" style={{ background: isConnected ? p.bg : "#EDEDEA", color: isConnected ? p.mk : "#A1A1AA" }}>
                  {p.letter}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{p.name}</span>
                    <span className="rounded-full px-2 py-[2px] text-[10px] font-semibold" style={{ color: isConnected ? "#047857" : "#52525B", background: isConnected ? "#ECFDF5" : "#F4F4F2" }}>
                      {isConnected ? "Connected" : "Not connected"}
                    </span>
                  </div>
                  <div className="mt-[3px] text-xs text-[#A1A1AA]">{p.desc}</div>
                </div>
                {isConnected ? (
                  <div className="flex gap-2">
                    <form action={syncNow}>
                      <input type="hidden" name="platform" value={p.slug} />
                      <button type="submit" className={connBtn} style={{ borderColor: "#E2E2DE" }}>Sync now</button>
                    </form>
                    <form action={disconnect}>
                      <input type="hidden" name="platform" value={p.key} />
                      <button type="submit" className={connBtn} style={{ borderColor: "#E2E2DE", color: "#E11D48" }}>Disconnect</button>
                    </form>
                  </div>
                ) : p.disabled ? (
                  <span className="text-xs text-[#A1A1AA]">Not configured</span>
                ) : p.needsDomain ? (
                  <form action="/api/integrations/shopify/connect" method="get" className="flex gap-2">
                    <input name="shop" placeholder="my-store.myshopify.com" required className="h-[34px] w-48 rounded-[9px] border bg-[#FBFBFA] px-3 text-xs outline-none" style={{ borderColor: "#E2E2DE" }} />
                    <button type="submit" className={primBtn} style={{ background: ACCENT }}>Connect</button>
                  </form>
                ) : (
                  <form action={`/api/integrations/${p.slug}/connect`} method="get">
                    <button type="submit" className={primBtn} style={{ background: ACCENT }}>Connect</button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Cost Configuration */}
      <div className="rounded-[18px] border bg-white p-[22px_24px]" style={{ borderColor: "#E7E7E3", boxShadow: "0 1px 2px rgba(24,24,27,.04)" }}>
        <h2 className="text-[15.5px] font-bold tracking-tight">Cost configuration</h2>
        <p className="mb-[18px] mt-[5px] text-[12.5px] text-[#A1A1AA]">Used to calculate your true profit and unit economics.</p>
        <form action={updateCosts}>
          <div className="grid grid-cols-2 gap-4">
            {costFields.map((f) => (
              <div key={f.name}>
                <label htmlFor={f.name} className="mb-1.5 block text-[12.5px] font-semibold text-[#3F3F46]">{f.label}</label>
                <div className="flex h-10 items-center rounded-[10px] border bg-[#FBFBFA] px-3" style={{ borderColor: "#E2E2DE" }}>
                  {f.prefix && <span className="mr-1 text-[13px] text-[#A1A1AA]">{f.prefix}</span>}
                  <input id={f.name} name={f.name} type="number" step={f.step} defaultValue={f.value} className="min-w-0 flex-1 border-none bg-transparent font-mono text-sm font-medium outline-none" />
                  {f.suffix && <span className="ml-1 text-[13px] text-[#A1A1AA]">{f.suffix}</span>}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-[22px] flex justify-end gap-[10px]">
            <button type="reset" className="h-10 cursor-pointer rounded-[10px] border bg-white px-[18px] text-[13px] font-semibold text-[#52525B]" style={{ borderColor: "#E2E2DE" }}>Reset</button>
            <button type="submit" className="h-10 cursor-pointer rounded-[10px] border-none px-5 text-[13px] font-semibold text-white" style={{ background: ACCENT, boxShadow: "0 2px 8px -2px rgba(79,70,229,.5)" }}>Save changes</button>
          </div>
        </form>
      </div>
    </div>
  );
}
