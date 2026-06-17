import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { syncShopify } from "@/lib/connectors/shopify";
import { syncMeta } from "@/lib/connectors/meta";
import { syncEventbrite } from "@/lib/connectors/eventbrite";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
    await db.connectedAccountToken
      .delete({ where: { accountId_platform: { accountId: uid, platform } } })
      .catch(() => null);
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
    { name: "shippingPerOrder", label: "Shipping cost per order ($)", value: Number(config?.shippingPerOrder ?? 0), step: "0.01" },
    { name: "paymentProcessorPct", label: "Payment processor fee (%)", value: Number(config?.paymentProcessorPct ?? 0.029) * 100, step: "0.01" },
    { name: "paymentProcessorFixed", label: "Payment processor fixed fee ($)", value: Number(config?.paymentProcessorFixed ?? 0.3), step: "0.01" },
    { name: "otherCostsPct", label: "Other costs (% of revenue)", value: Number(config?.otherCostsPct ?? 0) * 100, step: "0.1" },
  ];

  const platforms = [
    { key: "SHOPIFY" as const, slug: "shopify", name: "Shopify", description: "Sync orders and revenue", needsDomain: true, disabled: false },
    { key: "META" as const, slug: "meta", name: "Meta Ads", description: "Sync ad spend from Facebook & Instagram", needsDomain: false, disabled: !process.env.META_APP_ID },
    { key: "EVENTBRITE" as const, slug: "eventbrite", name: "Eventbrite", description: "Sync ticket sales as revenue", needsDomain: false, disabled: !process.env.EVENTBRITE_CLIENT_ID },
  ];

  return (
    <div className="max-w-2xl space-y-6 p-6">
      <PageHeader title="Settings" description="Manage your connected platforms and cost configuration." />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Connected Platforms</CardTitle>
          <CardDescription>Connect your store, ad accounts, and ticketing platforms.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {platforms.map((p) => {
            const token = connectedMap[p.key];
            const isConnected = !!token;

            return (
              <div key={p.key} className="flex items-start justify-between gap-4 rounded-lg border border-zinc-200 p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-zinc-900">{p.name}</span>
                    <Badge variant={isConnected ? "default" : "secondary"} className="text-[10px]">
                      {isConnected ? "Connected" : "Not connected"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500">{p.description}</p>
                  {isConnected && (
                    <p className="mt-1 text-xs text-zinc-400">
                      {token.shopDomain ? `${token.shopDomain} · ` : ""}
                      Last synced {token.updatedAt.toLocaleDateString("en-AU")}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  {isConnected ? (
                    <>
                      <form action={syncNow}>
                        <input type="hidden" name="platform" value={p.slug} />
                        <Button type="submit" variant="outline" size="sm">Sync</Button>
                      </form>
                      <form action={disconnect}>
                        <input type="hidden" name="platform" value={p.key} />
                        <Button type="submit" variant="destructive" size="sm">Disconnect</Button>
                      </form>
                    </>
                  ) : p.disabled ? (
                    <span className="text-xs text-zinc-400">Not configured</span>
                  ) : p.needsDomain ? (
                    <form action="/api/integrations/shopify/connect" method="get" className="flex gap-2">
                      <Input name="shop" placeholder="my-store.myshopify.com" required className="h-8 w-48 text-xs" />
                      <Button type="submit" size="sm">Connect</Button>
                    </form>
                  ) : (
                    <form action={`/api/integrations/${p.slug}/connect`} method="get">
                      <Button type="submit" size="sm">Connect</Button>
                    </form>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cost Configuration</CardTitle>
          <CardDescription>These values are used to calculate your true profit and unit economics.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={updateCosts} className="space-y-4">
            {costFields.map((f) => (
              <div key={f.name}>
                <label htmlFor={f.name} className="block text-sm font-medium text-zinc-700">
                  {f.label}
                </label>
                <Input
                  id={f.name}
                  name={f.name}
                  type="number"
                  step={f.step}
                  defaultValue={f.value.toFixed(2)}
                  className="mt-1"
                />
              </div>
            ))}
            <Button type="submit">Save Changes</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
