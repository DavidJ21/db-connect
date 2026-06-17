import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { syncShopify } from "@/lib/connectors/shopify";
import { syncMeta } from "@/lib/connectors/meta";
import { syncEventbrite } from "@/lib/connectors/eventbrite";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default async function IntegrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const { connected } = await searchParams;

  const tokens = await db.connectedAccountToken.findMany({
    where: { accountId: userId },
    select: { platform: true, shopDomain: true, updatedAt: true, tokenExpiresAt: true },
  });

  const connectedMap = Object.fromEntries(tokens.map((t) => [t.platform, t]));

  async function disconnect(formData: FormData) {
    "use server";
    const { userId: uid } = await auth();
    if (!uid) return;
    const platform = formData.get("platform") as "SHOPIFY" | "META" | "EVENTBRITE";
    await db.connectedAccountToken
      .delete({ where: { accountId_platform: { accountId: uid, platform } } })
      .catch(() => null);
    revalidatePath("/integrations");
  }

  async function syncNow(formData: FormData) {
    "use server";
    const { userId: uid } = await auth();
    if (!uid) return;
    const platform = formData.get("platform") as string;
    if (platform === "shopify") await syncShopify(uid);
    else if (platform === "meta") await syncMeta(uid);
    else if (platform === "eventbrite") await syncEventbrite(uid);
    revalidatePath("/integrations");
  }

  const platforms = [
    {
      key: "SHOPIFY" as const,
      slug: "shopify",
      name: "Shopify",
      description: "Sync orders and revenue from your store",
      needsDomain: true,
    },
    {
      key: "META" as const,
      slug: "meta",
      name: "Meta Ads",
      description: "Sync ad spend from Facebook & Instagram campaigns",
      needsDomain: false,
      disabled: !process.env.META_APP_ID,
    },
    {
      key: "EVENTBRITE" as const,
      slug: "eventbrite",
      name: "Eventbrite",
      description: "Sync ticket sales as revenue",
      needsDomain: false,
      disabled: !process.env.EVENTBRITE_CLIENT_ID,
    },
  ];

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Integrations</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Connect your platforms to start pulling data into your dashboard.
        </p>
      </div>

      {connected && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          Successfully connected{" "}
          <span className="font-medium">
            {connected.charAt(0).toUpperCase() + connected.slice(1)}
          </span>
          .
        </div>
      )}

      <div className="space-y-4">
        {platforms.map((p) => {
          const token = connectedMap[p.key];
          const isConnected = !!token;

          return (
            <Card key={p.key}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <CardTitle className="text-base">{p.name}</CardTitle>
                    <CardDescription className="mt-0.5">{p.description}</CardDescription>
                  </div>
                  <Badge variant={isConnected ? "default" : "secondary"} className="shrink-0 mt-0.5">
                    {isConnected ? "Connected" : "Not connected"}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent>
                {isConnected ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-zinc-500">
                      {token.shopDomain ? `${token.shopDomain} · ` : ""}
                      Last synced {token.updatedAt.toLocaleDateString("en-AU")}
                    </p>
                    <div className="flex gap-2">
                      <form action={syncNow}>
                        <input type="hidden" name="platform" value={p.slug} />
                        <Button type="submit" variant="outline" size="sm">
                          Sync now
                        </Button>
                      </form>
                      <form action={disconnect}>
                        <input type="hidden" name="platform" value={p.key} />
                        <Button type="submit" variant="destructive" size="sm">
                          Disconnect
                        </Button>
                      </form>
                    </div>
                  </div>
                ) : p.disabled ? (
                  <p className="text-xs text-zinc-400">
                    Configure {p.name} credentials in .env.local to enable.
                  </p>
                ) : p.needsDomain ? (
                  <form
                    action="/api/integrations/shopify/connect"
                    method="get"
                    className="flex gap-2 max-w-sm"
                  >
                    <Input
                      name="shop"
                      placeholder="my-store.myshopify.com"
                      required
                      className="text-sm"
                    />
                    <Button type="submit" size="sm">
                      Connect
                    </Button>
                  </form>
                ) : (
                  <form action={`/api/integrations/${p.slug}/connect`} method="get">
                    <Button type="submit" size="sm">
                      Connect {p.name}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
